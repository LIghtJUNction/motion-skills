"""Focused Blender checks for editable scene relationships.

Run with Blender's Python: blender --background --factory-startup
--python-exit-code 1 --python this_file.py
"""
import importlib.util
import math
from pathlib import Path
import unittest

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("editable_scene", HERE / "editable_scene.py")
scene = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scene)


class EditableSceneChecks(unittest.TestCase):
    def setUp(self):
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete(use_global=False)
        self.material = bpy.data.materials.new("Test ink")

    def label(self, **kwargs):
        settings = dict(name="Bound text", text="HILL", material=self.material,
                        surface=scene.planar_surface(), width=None, height=0.5,
                        align="LEFT", segment_length=0.06)
        settings.update(kwargs)
        return scene.SurfaceText(**settings)

    def test_cylinder_vertices_share_surface_radius(self):
        label = self.label(surface=scene.cylinder_surface(1.25), normal_offset=0.004)
        self.assertGreater(len(label.object.data.vertices), 20)
        for vertex in label.object.data.vertices:
            radius = math.hypot(vertex.co.x, vertex.co.y)
            self.assertAlmostEqual(radius, 1.254, places=5)

    def test_edit_preserves_cap_height_and_left_anchor(self):
        label = self.label(text="HI", offset=(-0.7, 1.0))
        def bounds():
            vertices = label.object.data.vertices
            return min(v.co.x for v in vertices), max(v.co.z for v in vertices) - min(v.co.z for v in vertices)
        first = bounds()
        label.update(text="HILL")
        self.assertAlmostEqual(bounds()[0], first[0], places=6)
        self.assertAlmostEqual(bounds()[1], first[1], places=6)

    def test_graphic_resamples_fixed_fold_after_offset(self):
        def position(u, v):
            return (u, 0.15 * math.sin(5 * u + 0.7 * v), v)
        surface = scene.parametric_surface(position)
        label = self.label(surface=surface, normal_offset=0.0)
        before = [tuple(v.co) for v in label.object.data.vertices]
        label.update(offset=(0.31, 0.0))
        after = [tuple(v.co) for v in label.object.data.vertices]
        self.assertEqual(len(before), len(after))
        differences = [b[1] - a[1] for a, b in zip(before, after)]
        self.assertGreater(max(differences) - min(differences), 0.1)
        for vertex in label.object.data.vertices:
            self.assertAlmostEqual(vertex.co.y, position(vertex.co.x, vertex.co.z)[1], places=5)
        label.update(offset=(0.0, 0.0))
        self.assertEqual(before, [tuple(v.co) for v in label.object.data.vertices])

    def test_finite_surface_clips_before_curvature(self):
        def position(u, v):
            return (u, 0.1 * math.sin(4 * u), v)
        label = self.label(text="HI", surface=scene.parametric_surface(position),
                           bounds=(-0.1, 0.3, -0.3, 0.3), normal_offset=0.0,
                           offset=(0.1, 0.0))
        self.assertGreater(len(label.object.data.polygons), 0)
        for vertex in label.object.data.vertices:
            self.assertGreaterEqual(vertex.co.x, -0.100001)
            self.assertLessEqual(vertex.co.x, 0.300001)
            self.assertAlmostEqual(vertex.co.y, position(vertex.co.x, vertex.co.z)[1], places=5)
        label.update(offset=(3.0, 0.0))
        self.assertEqual(len(label.object.data.polygons), 0)

    def test_empty_text_and_repeated_edits_release_old_meshes(self):
        label = self.label(text="HI")
        meshes_before = len(bpy.data.meshes)
        for text in ["HILL", "", "HI", "HILL", "", "HI"]:
            label.update(text=text)
            if not text:
                self.assertEqual(len(label.object.data.vertices), 0)
        self.assertEqual(len(bpy.data.meshes), meshes_before)

    def test_lamp_and_native_light_share_parent_transform(self):
        root = bpy.data.objects.new("Lamp root", None)
        bpy.context.collection.objects.link(root)
        light_data = bpy.data.lights.new("Lamp source", "POINT")
        light = bpy.data.objects.new("Lamp source", light_data)
        bpy.context.collection.objects.link(light)
        scene.parent_local(light, root, (0.2, 0.0, 1.6))
        root.location = (1.0, 2.0, 0.0)
        bpy.context.view_layer.update()
        self.assertLess((light.matrix_world.translation - Vector((1.2, 2.0, 1.6))).length, 1e-6)
        root.location = (-1.0, 2.0, 0.0)
        bpy.context.view_layer.update()
        self.assertLess((light.matrix_world.translation - Vector((-0.8, 2.0, 1.6))).length, 1e-6)

    def test_tracks_are_seekable_and_hold_declared_ends(self):
        track = [(0.0, (-1.0, 0.0)), (1.0, (1.0, 2.0)), (2.0, (-1.0, 0.0))]
        expected = scene.pose_at(0.37, track)
        scene.pose_at(1.9, track)
        self.assertEqual(scene.pose_at(0.37, track), expected)
        self.assertEqual(scene.pose_at(-1.0, track), (-1.0, 0.0))
        self.assertEqual(scene.pose_at(3.0, track), (-1.0, 0.0))
        with self.assertRaises(ValueError):
            scene.pose_at(0.1, [(0.0, 0), (0.0, 1)])

    def test_fixed_font_size_preserves_existing_glyph_and_baseline(self):
        label = self.label(text="M", height=None, font_size=0.97,
                           align_y="BASELINE", offset=(-0.2, 1.1))
        limit = max(v.co.x for v in label.object.data.vertices)
        def first_glyph_vertical_bounds():
            vertices = [v.co for v in label.object.data.vertices if v.co.x < limit - 0.01]
            return min(v.z for v in vertices), max(v.z for v in vertices)
        expected = first_glyph_vertical_bounds()
        for text in ["MS", "Mg", "MI", "M"]:
            label.update(text=text)
            observed = first_glyph_vertical_bounds()
            self.assertAlmostEqual(observed[0], expected[0], places=6)
            self.assertAlmostEqual(observed[1], expected[1], places=6)
        label.update(font_size=1.1)
        enlarged = first_glyph_vertical_bounds()
        self.assertAlmostEqual(enlarged[1] - enlarged[0],
                               (expected[1] - expected[0]) * 1.1 / 0.97, places=6)

    def test_rejected_edit_leaves_source_and_geometry_consistent(self):
        label = self.label(text="M", height=None, font_size=0.97, align_y="BASELINE")
        before = [tuple(v.co) for v in label.object.data.vertices]
        with self.assertRaises(ValueError):
            label.update(text="NEW", font_size=0.0)
        self.assertEqual(label.text, "M")
        self.assertEqual(before, [tuple(v.co) for v in label.object.data.vertices])
        label.update(text="NEW", font_size=1.0)
        self.assertEqual(label.text, "NEW")
        self.assertTrue(label.object.data.vertices)

    def test_small_valid_surface_derivatives_are_not_degenerate(self):
        surface = scene.parametric_surface(lambda u, v: (0.005 * u, 0.0, 0.004 * v))
        point, normal = surface(0.1, 0.2)
        self.assertLess((normal - Vector((0.0, -1.0, 0.0))).length, 1e-6)
        with self.assertRaises(ValueError):
            scene.parametric_surface(lambda u, v: (0.0, 0.0, 0.0))(0.0, 0.0)

    def test_surface_normals_and_mesh_uvs_have_consistent_orientation(self):
        surface = scene.parametric_surface(lambda u, v: (u, 0.0, v))
        self.assertLess((surface(0.0, 0.0)[1] - Vector((0.0, -1.0, 0.0))).length, 1e-6)
        mesh = scene.make_surface_mesh("Receiver", surface, (-1, 1), (-1, 1), segments=(4, 3))
        self.assertEqual(len(mesh.data.polygons), 12)
        self.assertTrue(all(p.normal.y < -0.99 for p in mesh.data.polygons))
        self.assertTrue(all(0 <= c <= 1 for v in mesh.data.uv_layers.active.data for c in v.uv))


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(EditableSceneChecks)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful():
        raise RuntimeError("Editable material scene checks failed")
