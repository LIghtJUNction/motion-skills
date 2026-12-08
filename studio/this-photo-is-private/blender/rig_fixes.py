"""Narrow runtime repairs for the inspected Rain v3.2 asset.

The source .blend remains untouched. This repair preserves the driver and its
expression; it replaces one reference to a nonexistent bone with the actual
Stretch To endpoint used by the same deformation segment.
"""

DRIVER_PATH = 'pose.bones["DEF-Spine3"].bbone_easeout'
OLD_BONE = 'STR-Spine4'
END_BONE = 'STR-Spine5'


def _driver_state(rig):
    drivers = rig.animation_data.drivers if rig.animation_data else ()
    return {
        'total': len(drivers),
        'valid': sum(f.driver.is_valid for f in drivers),
        'invalid_paths': [f.data_path for f in drivers if not f.driver.is_valid],
    }


def apply_known_rig_fixes(rig):
    """Apply the precisely gated missing-target repair and return its audit.

    Call once after loading the rig, before applying body animation. No action,
    constraint, driver expression, or original asset file is removed or saved.
    """
    import bpy

    audit = {
        'fix': 'rain_v3_2_spine3_easeout_missing_target',
        'status': 'skipped',
        'driver_path': DRIVER_PATH,
        'source_file_saved': False,
        'before': _driver_state(rig),
    }

    def skip(reason):
        audit['reason'] = reason
        audit['after'] = _driver_state(rig)
        return audit

    if not rig.animation_data:
        return skip('Rig has no animation data.')
    if OLD_BONE in rig.pose.bones or END_BONE not in rig.pose.bones:
        return skip('Expected missing STR-Spine4 and existing STR-Spine5 pattern is absent.')
    segment = rig.pose.bones.get('DEF-Spine3')
    if segment is None:
        return skip('Expected deformation segment is absent.')
    endpoints = [
        c.subtarget for c in segment.constraints
        if c.type == 'STRETCH_TO' and c.target == rig
    ]
    audit['stretch_to_endpoints'] = endpoints
    if endpoints != [END_BONE]:
        return skip('The segment does not have the single expected Stretch To endpoint.')
    curves = [f for f in rig.animation_data.drivers if f.data_path == DRIVER_PATH]
    if len(curves) != 1:
        return skip('Expected exactly one matching driver.')
    curve = curves[0]
    driver = curve.driver
    audit['expression'] = driver.expression
    if curve.array_index != 0 or driver.type != 'SCRIPTED' or driver.expression != 'scale-1':
        return skip('Driver array index, type, or expression differs from the inspected asset.')
    if len(driver.variables) != 1:
        return skip('Driver does not have exactly one variable.')
    variable = driver.variables[0]
    if variable.name != 'scale' or variable.type != 'TRANSFORMS' or len(variable.targets) != 1:
        return skip('Driver variable differs from the inspected asset.')
    target = variable.targets[0]
    if target.id != rig or target.transform_type != 'SCALE_Y' or target.transform_space != 'LOCAL_SPACE':
        return skip('Driver target object, channel, or space differs from the inspected asset.')
    audit['target_before'] = target.bone_target
    if target.bone_target == END_BONE:
        audit['status'] = 'already_applied'
        audit['target_after'] = target.bone_target
        audit['after'] = _driver_state(rig)
        return audit
    if target.bone_target != OLD_BONE:
        return skip('Driver target is neither the known missing bone nor its verified endpoint.')

    target.bone_target = END_BONE
    rig.update_tag(refresh={'OBJECT', 'DATA', 'TIME'})
    bpy.context.scene.frame_set(bpy.context.scene.frame_current)
    bpy.context.view_layer.update()
    audit['status'] = 'applied'
    audit['target_after'] = target.bone_target
    audit['evaluated_value'] = segment.bbone_easeout
    audit['after'] = _driver_state(rig)
    return audit
