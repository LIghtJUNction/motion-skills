"""Editable street study for Motion Skills. Distances in metres, time in frames."""
from math import pi
from assets import example_block, vehicles
from lib import shot
from lib.core import R, T, collection


def drive(kind, name, x, start, speed, color):
    car = vehicles.rig(kind, collection('traffic'), name, color, metal=0.25)
    root = car['root']
    root.rotation_euler.z = pi / 2 if speed > 0 else -pi / 2
    # Wheel spin follows arc length. The right front wheel has a mirrored axle.
    for frame in range(shot.FRAMES + 2):
        distance = speed * (frame - 1) / shot.FPS
        root.location = (x, start + distance, 0)
        root.keyframe_insert('location', frame=frame)
        for key, sign in (('fl', 1), ('fr', -1), ('rear', 1)):
            wheel = car[key]
            wheel.rotation_euler.y = sign * abs(speed) * (frame - 1) / (shot.FPS * car['d'].r)
            wheel.keyframe_insert('rotation_euler', index=1, frame=frame)


def build():
    example_block.build()
    blocks = collection('side_streets')
    for seed, spec in enumerate((
        (-42, 82, -19, 123, 48, 'brick_red'),
        (-41, 131, -15, 165, 29, 'brick_brown'),
        (58, 110, 92, 164, 36, 'concrete_clean'),
        (-93, 194, -55, 237, 63, 'brick_tan'),
        (52, 186, 86, 232, 42, 'brick_red'),
    ), 10):
        example_block.block(blocks, *spec, seed)
    curb = collection('curbside')
    paints = ((0.13, 0.17, 0.2), (0.54, 0.5, 0.43), (0.15, 0.02, 0.01), (0.02, 0.04, 0.08))
    for side in (-1, 1):
        for n, y in enumerate((99, 113, 122, 130, 148, 156, 197, 217, 226, 240)):
            vehicles.put('sedan', curb, T(side*9, y + side*3, 0) @ R(side*90),
                         paints[(n+side) % 4], variant=n % 3)
    drive('taxi', 'Cab', 3.5, 136, 8.0, (1.0, 0.47, 0.008))
    drive('bus', 'CrossingBus', -4, 222, -7.5, (0.58, 0.62, 0.62))
