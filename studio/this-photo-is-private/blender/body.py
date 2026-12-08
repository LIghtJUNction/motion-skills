"""Deterministic, grounded body acting for Rain: ``apply_body(rig, t)``.

Body only. No mouth, eye, eyebrow, or face property is changed. Transform
controls use XYZ Euler channels so the caller can bake all CONTROL_BONES.
The pose is recomputed from time, including follow-through, with no simulation.
Keep the original armature drivers; clear only its action when starting a bake.
"""
from math import sin, pi, exp, radians
import bpy
from mathutils import Vector, Matrix

_FINGERS = ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb')
CONTROL_BONES = (
    'MSTR-Pelvis', 'FK-Spine', 'FK-RibCage', 'FK-Chest', 'FK-Neck',
    'FK-Head', 'MSTR-Clavicle.L', 'MSTR-Clavicle.R',
    'IK-Hand.L', 'IK-Hand.R', 'IK-Pole-Forearm.L', 'IK-Pole-Forearm.R',
    'MSTR-Foot.L', 'MSTR-Foot.R',
    'FK-Hair_Ponytail1', 'FK-Hair_Ponytail2', 'FK-Hair_Ponytail3',
    'FK-Hair_Ponytail4', 'FK-Hair_Strand1', 'FK-Hair_Strand2',
    'FK-Scarf1', 'FK-Scarf2', 'FK-Scarf3',
) + tuple(f'FK-{f}{j}.{s}' for s in ('L', 'R')
          for f in _FINGERS for j in (1, 2, 3))

FIXED_PROPERTIES = {
    'ik_spine': 0.0, 'ik_arm_left': 1.0, 'ik_arm_right': 1.0,
    'ik_leg_left': 1.0, 'ik_leg_right': 1.0,
    'ik_fingers_left': 0.0, 'ik_fingers_right': 0.0,
    'ik_stretch_arms': 0.0, 'ik_stretch_legs': 0.0,
    'ik_pole_follow_hands': 0.0,
    'ik_parents_arm_left': 0, 'ik_parents_arm_right': 0,
}


def _smooth(u):
    u = min(1.0, max(0.0, u))
    return u*u*u*(u*(u*6.0-15.0)+10.0)


def _lerp(a, b, u):
    if isinstance(a, (tuple, list)):
        return tuple(x+(y-x)*u for x,y in zip(a,b))
    return a+(b-a)*u


def _curve(t, keys):
    if t <= keys[0][0]:
        return keys[0][1]
    for (ta,a),(tb,b) in zip(keys,keys[1:]):
        if t <= tb:
            return _lerp(a,b,_smooth((t-ta)/(tb-ta)))
    return keys[-1][1]


def _envelope(t, a, b, c, d):
    return _smooth((t-a)/(b-a))*(1.0-_smooth((t-c)/(d-c)))


def _rot(rig, name, degrees):
    rig.pose.bones[name].rotation_euler = tuple(radians(v) for v in degrees)


def _armature_matrix(rig, name, matrix):
    """Set an unconstrained animator control in rig-object coordinates."""
    rig.pose.bones[name].matrix = matrix


def _point(rig, name, xyz):
    matrix = rig.pose.bones[name].matrix.copy()
    matrix.translation = xyz
    _armature_matrix(rig,name,matrix)


def _hand_matrix(side, xyz, fingers, palm):
    # Rain's hand-local Y follows metacarpals. Its local X is the palm
    # normal on the left and the inverse normal on the right.
    yy = Vector(fingers).normalized()
    xx = Vector(palm) * (1.0 if side == 'L' else -1.0)
    xx = (xx - yy*xx.dot(yy)).normalized()
    zz = xx.cross(yy).normalized()
    xx = yy.cross(zz).normalized()
    mat = Matrix((xx,yy,zz)).transposed().to_4x4()
    mat.translation = xyz
    return mat


def _hand(rig, side, t, poses):
    # Quaternion interpolation prevents wrist flips while moving between
    # downward relaxed hands and upright posing/stop gestures.
    if t <= poses[0][0]:
        k = poses[0]; mat = _hand_matrix(side,*k[1:4])
    elif t >= poses[-1][0]:
        k = poses[-1]; mat = _hand_matrix(side,*k[1:4])
    else:
        for a,b in zip(poses,poses[1:]):
            if a[0] <= t <= b[0]:
                u = _smooth((t-a[0])/(b[0]-a[0]))
                ma = _hand_matrix(side,*a[1:4])
                mb = _hand_matrix(side,*b[1:4])
                mat = ma.to_quaternion().slerp(mb.to_quaternion(),u).to_matrix().to_4x4()
                mat.translation = Vector(a[1]).lerp(Vector(b[1]),u)
                break
    _armature_matrix(rig,'IK-Hand.'+side,mat)


def _fingers(rig, side, t):
    # Different joint curls avoid an extruded, rigid "mitt" silhouette.
    promise = _envelope(t,.65,1.12,2.55,3.25) if side=='R' else 0.0
    peace = _envelope(t,2.85,3.55,5.95,6.50) if side=='R' else 0.0
    brace = _envelope(t,6.40,6.93,7.35,8.12)
    stop = _envelope(t,10.83,11.63,15.5,16.1) if side=='R' else 0.0
    for finger in ('Index','Middle','Ring','Pinky'):
        i = ('Index','Middle','Ring','Pinky').index(finger)
        relaxed = (12+2*i,18+3*i,8+2*i)
        confident = (4,4,3) if finger=='Index' else (65,78,42)
        v_sign = (1,2,1) if finger in ('Index','Middle') else (72,82,45)
        sneezing = (42+4*i,53+3*i,25+2*i)
        opened = (3+2*i,5+2*i,3+2*i)
        angles = tuple(relaxed)
        for weight,target in ((promise,confident),(peace,v_sign),(brace,sneezing),(stop,opened)):
            angles = _lerp(angles,target,weight)
        spread = 0.0
        spread += peace * ((-10,11,0,2)[i])
        spread += stop * ((-10,-2,5,11)[i])
        sign = -1.0 if side=='L' else 1.0
        for j,curl in enumerate(angles,1):
            _rot(rig,f'FK-{finger}{j}.{side}',(curl,0,sign*spread if j==1 else 0))
    # The thumb closes across a fist but opens away from the camera palm.
    thumb = _lerp((18,16,9),(43,40,25),max(promise,peace,brace))
    thumb = _lerp(thumb,(4,6,4),stop)
    sign = -1.0 if side=='L' else 1.0
    for j,curl in enumerate(thumb,1):
        _rot(rig,f'FK-Thumb{j}.{side}',(curl,0,sign*(-8*stop if j==1 else 0)))


# Each entry: time, wrist in metres, finger direction, outward palm normal.
_RIGHT_HAND = (
    (0.00,(-.180,-.052,.905),(0,-.13,-1),(1,-.15,0)),
    (0.42,(-.143,-.145,1.025),(.22,-.12,-1),(1,-.4,0)),
    (0.74,(-.180,-.130,1.075),(-.05,0,1),(.2,-1,0)),
    (1.20,(-.215,-.180,1.265),(-.05,0,1),(.15,-1,0)),
    (1.88,(-.218,-.192,1.285),(-.03,0,1),(.15,-1,0)),
    (2.65,(-.198,-.190,1.255),(-.05,0,1),(.15,-1,0)),
    (3.52,(-.245,-.175,1.365),(-.10,-.05,1),(.12,-1,0)),
    (4.72,(-.239,-.184,1.372),(-.12,-.03,1),(.12,-1,0)),
    (5.80,(-.247,-.180,1.364),(-.08,-.04,1),(.12,-1,0)),
    (6.58,(-.219,-.208,1.300),(.15,-.03,1),(.5,-1,.1)),
    (6.91,(-.185,-.245,1.278),(.30,-.05,.8),(.4,-1,0)),
    (7.17,(-.193,-.334,1.148),(.35,-.1,.8),(.4,-1,0)),
    (7.55,(-.198,-.296,1.185),(.24,-.05,1),(.5,-1,0)),
    (8.36,(-.193,-.154,1.041),(.2,-.05,-1),(1,-.3,0)),
    (9.25,(-.194,-.131,1.058),(.2,-.05,-1),(1,-.3,0)),
    (10.40,(-.207,-.181,1.168),(-.12,0,1),(.2,-1,0)),
    (11.10,(-.211,-.277,1.294),(-.06,-.1,1),(.05,-1,0)),
    (11.90,(-.065,-.440,1.360),(-.03,0,1),(0,-1,0)),
    (12.65,(-.063,-.435,1.360),(-.03,0,1),(0,-1,0)),
    (13.55,(-.228,-.330,1.302),(-.22,0,1),(.12,-1,0)),
    (15.00,(-.237,-.305,1.293),(-.25,0,1),(.15,-1,0)),
)
_LEFT_HAND = (
    (0.00,(.183,-.061,.913),(0,-.1,-1),(-1,-.13,0)),
    (0.46,(.137,-.153,1.015),(-.25,-.1,-1),(-1,-.3,0)),
    (1.15,(.178,-.065,.912),(0,-.1,-1),(-1,-.12,0)),
    (2.70,(.180,-.065,.921),(0,-.1,-1),(-1,-.2,0)),
    (3.55,(.178,-.093,1.006),(-.15,-.1,-1),(-1,-.3,0)),
    (5.90,(.174,-.090,1.013),(-.15,-.1,-1),(-1,-.3,0)),
    (6.80,(.191,-.145,1.031),(-.10,-.15,-1),(-1,-.3,0)),
    (7.20,(.224,-.220,1.004),(-.10,-.55,-.7),(-1,-.3,0)),
    (7.68,(.201,-.167,1.010),(-.12,-.2,-1),(-1,-.3,0)),
    (8.50,(.159,-.142,1.047),(-.2,-.2,-1),(-1,-.3,0)),
    (10.60,(.150,-.151,1.047),(-.2,-.2,-1),(-1,-.3,0)),
    (11.90,(.151,-.170,1.060),(-.18,-.2,-1),(-1,-.3,0)),
    (13.50,(.141,-.176,1.047),(-.18,-.2,-1),(-1,-.3,0)),
    (15.00,(.146,-.166,1.031),(-.18,-.2,-1),(-1,-.3,0)),
)


def apply_body(rig, t):
    """Apply this film's body pose at seconds ``t`` without inserting keys.

    The caller owns timeline/frame changes. Calling out of order gives the
    same pose. All coordinates are relative to Rain's armature object.
    """
    t = float(t)
    bones = rig.pose.bones
    props = bones['Properties_IKFK']
    for key,value in FIXED_PROPERTIES.items():
        props[key] = value
    for name in CONTROL_BONES:
        b = bones.get(name)
        if b is not None:
            b.rotation_mode = 'XYZ'
            b.location = (0,0,0)
            b.rotation_euler = (0,0,0)
            b.scale = (1,1,1)
    rig.update_tag()
    bpy.context.view_layer.update()

    # Weight changes remain in the pelvis. Feet never lift or slide.
    hip = _curve(t,((0,(0,-.018,0)),(.6,(.006,-.022,.002)),
        (1.4,(.003,-.017,0)),(3.7,(.015,-.023,.003)),
        (6.3,(.014,-.024,.003)),(6.82,(.009,-.020,-.003)),
        (7.15,(.002,-.052,.017)),(7.52,(.002,-.036,.012)),
        (8.4,(-.006,-.024,.004)),(10.5,(-.008,-.026,.008)),
        (12.0,(-.005,-.035,.024)),(13.8,(.004,-.027,.009)),
        (15,(.004,-.026,.008))))
    bones['MSTR-Pelvis'].location = hip
    _rot(rig,'MSTR-Pelvis',(0,0,_curve(t,((0,0),(3.5,-2),(6.2,-2),(7.2,0),(8.5,1.5),(12,1),(15,-1)))))

    breath = .42*sin(t*2*pi/3.7)
    anticipation = _envelope(t,6.22,6.70,6.83,7.02)
    snap = _curve(t,((0,0),(6.90,0),(7.16,1),(7.36,.72),(7.72,.23),(8.23,0),(15,0)))
    shy = _envelope(t,7.80,8.58,10.7,11.55)
    reach = _envelope(t,10.65,11.95,12.75,14.2)
    _rot(rig,'FK-Spine',(1.1+breath*.5-2*anticipation+7*snap+3.4*reach,0,
        _curve(t,((0,0),(3.5,1.5),(6,1.5),(7.2,0),(8.4,-1),(12,0),(15,1)))))
    _rot(rig,'FK-RibCage',(1+breath*.4-1.5*anticipation+7*snap+2.5*reach,0,0))
    _rot(rig,'FK-Chest',(.6+breath*.3-1.5*anticipation+4*snap+1.2*reach,
        _curve(t,((0,0),(2,1),(3.55,-3),(5.9,-3),(7.15,0),(8.5,4),(10.7,3),(12,0),(15,2))),0))
    neck = _curve(t,((0,(0,0,0)),(.65,(-1,0,0)),(1.3,(-2,-1,-1)),
        (3.65,(-2,-2,2)),(5.9,(-2,-2,2)),(6.82,(-5,0,1)),
        (7.15,(4,0,0)),(7.55,(2,0,0)),(8.5,(3,2,-2)),
        (10.4,(2,1,-2)),(11.95,(1,0,1)),(13.8,(0,-2,3)),(15,(0,-1,3))))
    _rot(rig,'FK-Neck',neck)
    head = _curve(t,((0,(0,0,-1)),(.64,(-2,1,1)),(1.16,(-3,1,0)),
        (1.90,(-1,1,-1)),(2.65,(-2,0,0)),(3.55,(-3,-3,6)),
        (5.85,(-2,-3,6)),(6.58,(-5,-1,2)),(6.87,(-7,0,1)),
        (7.16,(10,0,-2)),(7.42,(7,1,-2)),(7.80,(2,2,-1)),
        (8.55,(5,7,-5)),(9.36,(3,5,-4)),(10.30,(1,2,-3)),
        (11.18,(1,0,0)),(12.1,(-1,-2,2)),(13.65,(-2,-5,7)),(15,(-1,-4,6))))
    head = (head[0]+.22*sin(t*2.3),head[1],head[2]+.18*sin(t*1.8))
    _rot(rig,'FK-Head',head)
    for side in ('L','R'):
        sign = 1 if side=='L' else -1
        shrug = .006*anticipation+.010*shy-.004*snap
        clavicle=bones['MSTR-Clavicle.'+side]
        clavicle.location=clavicle.bone.matrix_local.to_3x3().inverted() @ Vector((0,0,shrug))
        _rot(rig,'MSTR-Clavicle.'+side,(0,sign*(2.1*anticipation+2.5*shy-2.5*snap),0))
        _fingers(rig,side,t)

    # Delayed analytic follow-through: no hidden state or physics bake.
    for i in range(1,5):
        delay=.055*i
        age=max(0,t-7.16-delay)
        impulse=(7.5+1.3*i)*exp(-age*2.6)*sin(age*10.5) if t>=7.16+delay else 0
        nod=_curve(t-delay,((0,0),(6.75,2),(7.18,-7),(7.45,1),(8.4,0),(15,0)))
        gravity_rest=(-22,-22,-14,-7)[i-1]
        _rot(rig,f'FK-Hair_Ponytail{i}',(gravity_rest+nod+impulse,
            .35*sin((t-delay)*2.0+i*.4),.8*sin((t-delay)*1.8+i*.25)))
    for i in (1,2):
        _rot(rig,f'FK-Hair_Strand{i}',(.35*sin(t*2.1-i*.7)+2.5*snap,0,.45*sin(t*1.8-i*.4)))
    for i in (1,2,3):
        _rot(rig,f'FK-Scarf{i}',(-2.3*snap+.4*sin(t*2.1-i*.6),0,.45*sin(t*1.5-i*.3)))

    bpy.context.view_layer.update()
    for side,dx,dy,turn in (('L',.018,-.010,-3),('R',-.018,.024,3)):
        name='MSTR-Foot.'+side
        rest=bones[name].bone.matrix_local.copy()
        rot=Matrix.Rotation(radians(turn),4,'Z')
        rest_rot=rot@rest.to_quaternion().to_matrix().to_4x4()
        rest_rot.translation=rest.translation+Vector((dx,dy,0))
        _armature_matrix(rig,name,rest_rot)
    _hand(rig,'L',t,_LEFT_HAND)
    _hand(rig,'R',t,_RIGHT_HAND)
    bpy.context.view_layer.update()
    # Elbow poles stay outside the torso and below shoulder level. This also
    # prevents the arm IK from changing its bending side near a raised hand.
    right_pole = _curve(t,((0,(-.38,.10,1.02)),(1.2,(-.39,.025,1.08)),
        (3.5,(-.40,.015,1.13)),(6.5,(-.38,.01,1.10)),
        (7.2,(-.39,-.10,1.00)),(8.5,(-.36,.03,1.02)),
        (11.2,(-.39,-.01,1.05)),(12,(-.39,-.09,1.06)),
        (13.5,(-.39,-.04,1.08)),(15,(-.39,-.03,1.08))))
    left_pole = _curve(t,((0,(.36,.10,1.02)),(3.5,(.36,.06,1.03)),
        (6.5,(.36,.035,1.02)),(7.2,(.39,-.08,.96)),
        (8.5,(.35,.03,1.03)),(11.9,(.34,-.03,1.04)),(15,(.35,.03,1.02))))
    _point(rig,'IK-Pole-Forearm.R',right_pole)
    _point(rig,'IK-Pole-Forearm.L',left_pole)
    bpy.context.view_layer.update()
