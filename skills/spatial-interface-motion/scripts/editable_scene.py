"""Editable Blender scene primitives.

Import inside Blender. Coordinates are caller-owned scene units. Surfaces map
horizontal arc-length/width u and vertical v to local position and normal.
The default front faces -Y; callers own world transforms and rendering.
"""
from __future__ import annotations
import math
from pathlib import Path
from typing import Callable, Sequence
import bpy
from mathutils import Vector

_UNSET = object()


def smoothstep(value: float) -> float:
    """A clamped cubic interval with zero end velocity."""
    x = max(0.0, min(1.0, float(value)))
    return x * x * (3.0 - 2.0 * x)


def pose_at(seconds: float, keyframes: Sequence[tuple[float, object]]):
    """Evaluate a scalar/vector track from absolute seconds, with held ends."""
    if not keyframes:
        raise ValueError("pose_at requires at least one keyframe")
    if any(b[0] <= a[0] for a, b in zip(keyframes, keyframes[1:])):
        raise ValueError("keyframe times must be strictly increasing")
    if seconds <= keyframes[0][0]:
        return keyframes[0][1]
    if seconds >= keyframes[-1][0]:
        return keyframes[-1][1]
    for (ta, a), (tb, b) in zip(keyframes, keyframes[1:]):
        if ta <= seconds <= tb:
            blend = smoothstep((seconds - ta) / (tb - ta))
            if isinstance(a, (int, float)):
                return a + (b - a) * blend
            if len(a) != len(b):
                raise ValueError("vector keyframes must have equal dimensions")
            return tuple(x + (y - x) * blend for x, y in zip(a, b))
    raise AssertionError("unreachable interpolation interval")


def parent_local(child, parent, location=None):
    """Parent using explicit local coordinates, without an inverse-transform lag."""
    child.parent = parent
    child.matrix_parent_inverse.identity()
    if location is not None:
        child.location = location
    return child


def planar_surface():
    """Map local (u,v) to (u,0,v), with a -Y-facing normal."""
    def sample(u, v):
        return Vector((u, 0.0, v)), Vector((0.0, -1.0, 0.0))
    return sample


def cylinder_surface(radius: float):
    """Map u (arc length) and v (height) to the front of a Z-axis cylinder."""
    if radius <= 0:
        raise ValueError("cylinder radius must be positive")
    def sample(u, v):
        theta = u / radius
        normal = Vector((math.sin(theta), -math.cos(theta), 0.0))
        return Vector((radius * normal.x, radius * normal.y, v)), normal
    return sample


def parametric_surface(position_fn: Callable, epsilon: float = 1e-4):
    """Add normalized du-cross-dv normals to a caller's 3D position function."""
    if epsilon <= 0:
        raise ValueError("normal sample epsilon must be positive")
    def sample(u, v):
        point = Vector(position_fn(u, v))
        tangent_u = (Vector(position_fn(u + epsilon, v)) - Vector(position_fn(u - epsilon, v))) / (2 * epsilon)
        tangent_v = (Vector(position_fn(u, v + epsilon)) - Vector(position_fn(u, v - epsilon))) / (2 * epsilon)
        normal = tangent_u.cross(tangent_v)
        if normal.length_squared < 1e-18:
            raise ValueError("surface has a degenerate normal at this coordinate")
        normal.normalize()
        return point, normal
    return sample


def make_surface_mesh(name, surface, u_range, v_range, segments=(96, 96),
                      material=None, parent=None):
    """Create a UV-mapped mesh from the same function used by its editable ink."""
    nu, nv = int(segments[0]), int(segments[1])
    if nu < 1 or nv < 1 or u_range[1] <= u_range[0] or v_range[1] <= v_range[0]:
        raise ValueError("surface ranges and segment counts must be positive")
    vertices, faces = [], []
    for j in range(nv + 1):
        v = v_range[0] + (v_range[1] - v_range[0]) * j / nv
        for i in range(nu + 1):
            u = u_range[0] + (u_range[1] - u_range[0]) * i / nu
            vertices.append(tuple(surface(u, v)[0]))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    mesh = bpy.data.meshes.new(name + " geometry")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    uv = mesh.uv_layers.new(name="Surface coordinates")
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        for index in polygon.loop_indices:
            vertex_index = mesh.loops[index].vertex_index
            uv.data[index].uv = ((vertex_index % (nu + 1)) / nu,
                                (vertex_index // (nu + 1)) / nv)
    if material is not None:
        mesh.materials.append(material)
    if parent is not None:
        parent_local(obj, parent)
    return obj


def clip_polygon_to_bounds(points, bounds):
    """Clip a 2D polygon to rectangular surface bounds before deformation."""
    if bounds is None:
        return list(points)
    low_u, high_u, low_v, high_v = bounds
    polygon = list(points)
    for axis, bound, keep_greater in ((0, low_u, True), (0, high_u, False),
                                     (1, low_v, True), (1, high_v, False)):
        output = []
        if not polygon:
            break
        previous = polygon[-1]
        previous_inside = previous[axis] >= bound if keep_greater else previous[axis] <= bound
        for current in polygon:
            current_inside = current[axis] >= bound if keep_greater else current[axis] <= bound
            if current_inside != previous_inside:
                fraction = (bound - previous[axis]) / (current[axis] - previous[axis])
                intersection = tuple(previous[k] + fraction * (current[k] - previous[k]) for k in range(2))
                output.append(intersection)
            if current_inside:
                output.append(current)
            previous, previous_inside = current, current_inside
        polygon = output
    return polygon


class SurfaceText:
    """Editable text projected to a stable caller-defined surface.

    Native font geometry is triangulated and subdivided before mapping.
    Width/height fit the current string's glyph bounds with one uniform scale;
    those bounds can change when letters are edited. For stable typing, supply
    font_size, width=None, height=None and align_y="BASELINE". font_size scales
    native size-1 geometry; any width/height supplied remain upper fit bounds.
    CENTER preserves the existing glyph-bounds centering. BASELINE preserves
    the native font baseline. Offsets, fit bounds and segment_length use surface
    units. normal_offset separates coplanar ink while retaining surface shading.
    """

    def __init__(self, name, text, material, surface, width=1.0, height=None,
                 offset=(0.0, 0.0), normal_offset=0.002, segment_length=0.07,
                 font_path=None, parent=None, align="CENTER", bounds=None,
                 font_size=None, align_y="CENTER"):
        width, height, font_size = self._size_policy(width, height, font_size)
        if align not in {"LEFT", "CENTER", "RIGHT"}:
            raise ValueError("text alignment must be LEFT, CENTER, or RIGHT")
        if align_y not in {"CENTER", "BASELINE"}:
            raise ValueError("vertical alignment must be CENTER or BASELINE")
        offset = self._valid_offset(offset)
        if not math.isfinite(segment_length) or segment_length <= 0:
            raise ValueError("segment_length must be finite and positive")
        if not math.isfinite(normal_offset):
            raise ValueError("normal_offset must be finite")
        if bounds is not None:
            if (len(bounds) != 4 or any(not math.isfinite(v) for v in bounds)
                    or bounds[1] <= bounds[0] or bounds[3] <= bounds[2]):
                raise ValueError("bounds must be finite u_min,u_max,v_min,v_max")
        self.bounds = bounds
        self.name = name
        self.material = material
        self.surface = surface
        self.width = None if width is None else float(width)
        self.align = align
        self.align_y = align_y
        self.font_size = font_size
        self.height = None if height is None else float(height)
        self.offset = tuple(offset)
        self.normal_offset = float(normal_offset)
        self.segment_length = float(segment_length)
        self.font = bpy.data.fonts.load(str(Path(font_path))) if font_path else None
        self.text = None
        self._planar = []
        self._faces = []
        mesh = bpy.data.meshes.new(name + " mapped ink")
        self.object = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(self.object)
        if parent is not None:
            parent_local(self.object, parent)
        self.update(text=text)

    @staticmethod
    def _size_policy(width, height, font_size):
        values = tuple(None if value is None else float(value)
                       for value in (width, height, font_size))
        if all(value is None for value in values):
            raise ValueError("text needs width, height, or font_size")
        if any(value is not None and (not math.isfinite(value) or value <= 0)
               for value in values):
            raise ValueError("text dimensions and font_size must be finite and positive")
        return values

    @staticmethod
    def _valid_offset(offset):
        values = tuple(float(value) for value in offset)
        if len(values) != 2 or any(not math.isfinite(value) for value in values):
            raise ValueError("text offset must contain finite u and v")
        return values

    def _build_planar(self):
        curve = bpy.data.curves.new(self.name + " editable font", type="FONT")
        curve.body = self.text
        curve.align_x = "CENTER"
        curve.align_y = "BOTTOM_BASELINE" if self.align_y == "BASELINE" else "CENTER"
        curve.size = 1.0
        curve.resolution_u = 12
        curve.fill_mode = "BOTH"
        if self.font:
            curve.font = self.font
        original = bpy.data.objects.new(self.name + " font source", curve)
        bpy.context.collection.objects.link(original)
        bpy.context.view_layer.update()
        evaluated = original.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = bpy.data.meshes.new_from_object(evaluated)
        bpy.data.objects.remove(original, do_unlink=True)
        bpy.data.curves.remove(curve)
        self._planar, self._faces = [], []
        try:
            if not mesh.vertices:
                return
            xs = [v.co.x for v in mesh.vertices]
            ys = [v.co.y for v in mesh.vertices]
            xspan, yspan = max(xs) - min(xs), max(ys) - min(ys)
            if xspan < 1e-9 or yspan < 1e-9:
                return
            xcenter = min(xs) if self.align == "LEFT" else max(xs) if self.align == "RIGHT" else (max(xs) + min(xs)) / 2
            ycenter = 0.0 if self.align_y == "BASELINE" else (max(ys) + min(ys)) / 2
            scales = []
            if self.font_size is not None:
                scales.append(self.font_size)
            if self.width is not None:
                scales.append(self.width / xspan)
            if self.height is not None:
                scales.append(self.height / yspan)
            sx = sy = min(scales)
            coords = [Vector(((v.co.x - xcenter) * sx, (v.co.y - ycenter) * sy))
                      for v in mesh.vertices]
            mesh.calc_loop_triangles()
            for triangle in mesh.loop_triangles:
                a, b, c = (coords[i] for i in triangle.vertices)
                edge = max((a - b).length, (b - c).length, (c - a).length)
                count = max(1, math.ceil(edge / self.segment_length))
                grid = {}
                for i in range(count + 1):
                    for j in range(count + 1 - i):
                        point = a + (b - a) * (i / count) + (c - a) * (j / count)
                        grid[i, j] = len(self._planar)
                        self._planar.append((point.x, point.y))
                for i in range(count):
                    for j in range(count - i):
                        self._faces.append((grid[i, j], grid[i + 1, j], grid[i, j + 1]))
                        if i + j < count - 1:
                            self._faces.append((grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
        finally:
            bpy.data.meshes.remove(mesh)

    def update(self, text=None, offset=None, width=_UNSET, height=_UNSET,
               font_size=_UNSET):
        """Apply a validated edit safely in any frame order.

        Omitted sizing arguments preserve policy; explicit None removes a bound
        or fixed font size. Invalid arguments leave the previous source state
        intact. Empty text clears geometry. Fixed font_size with BASELINE
        alignment retains native glyph size and baseline through typing; active
        fit bounds can still reduce the whole string to fit.
        """
        new_text = self.text if text is None else str(text)
        new_width = self.width if width is _UNSET else width
        new_height = self.height if height is _UNSET else height
        new_font_size = self.font_size if font_size is _UNSET else font_size
        new_width, new_height, new_font_size = self._size_policy(
            new_width, new_height, new_font_size)
        new_offset = self.offset if offset is None else self._valid_offset(offset)
        changed = (new_text != self.text or new_width != self.width
                   or new_height != self.height or new_font_size != self.font_size)
        self.text = new_text
        self.width, self.height, self.font_size = new_width, new_height, new_font_size
        self.offset = new_offset
        if changed:
            self._build_planar()
        coordinates = [(u + self.offset[0], v + self.offset[1]) for u, v in self._planar]
        faces = self._faces
        if self.bounds is not None:
            clipped, faces = [], []
            for triangle in self._faces:
                polygon = clip_polygon_to_bounds([coordinates[i] for i in triangle], self.bounds)
                if len(polygon) < 3:
                    continue
                start = len(clipped)
                clipped.extend(polygon)
                for i in range(1, len(polygon) - 1):
                    faces.append((start, start + i, start + i + 1))
            coordinates = clipped
        vertices, normals = [], []
        for u, v in coordinates:
            point, normal = self.surface(u, v)
            vertices.append(tuple(point + normal * self.normal_offset))
            normals.append(tuple(normal))
        old_mesh = self.object.data
        mesh = bpy.data.meshes.new(self.name + " mapped ink")
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        mesh.materials.append(self.material)
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        if normals:
            mesh.normals_split_custom_set_from_vertices(normals)
        self.object.data = mesh
        bpy.data.meshes.remove(old_mesh)
        return self.object

    def dispose(self):
        """Remove only this label's object and geometry."""
        mesh = self.object.data
        bpy.data.objects.remove(self.object, do_unlink=True)
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
