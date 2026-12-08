"""Rain facial-bone adapter for normalized, acoustically aligned mouth controls.

All controls are set absolutely on each call, so sampling is deterministic and
does not accumulate transforms. The caller owns frame changes and keyframes.
Calibrated in the original Rain v3.2 rig by rendering REST/A/U/B/F/I close-ups.
This is an authored articulatory mapping from aligned phones, not captured lips.
"""
from math import radians

CONTROL_BONES = [
    'MSTR-Jaw','MSTR-Mouth','MSTR-UpperLip','MSTR-LowerLip',
    'ACT-Lips_Corner.L','ACT-Lips_Corner.R',
    'ACT-Eyelid_Upper.L','ACT-Eyelid_Upper.R',
    'ACT-Eyelid_Lower.L','ACT-Eyelid_Lower.R',
    'MSTR-Eyebrow.L','MSTR-Eyebrow.R',
]

def clamp(x,low=0.0,high=1.0):
    return max(low,min(high,float(x)))

def apply_face(rig,controls,smile=0.0,blink=(0.0,0.0),brow=(0.0,0.0)):
    """Apply mouth, closed-lip-safe smile, blink L/R and brow height L/R.

    Units are meters/radians in the original unscaled Rain rig. Generic values
    stay in 0..1; brow accepts -1..1. Lip closure overrides opening and rounding.
    """
    bones=rig.pose.bones
    for name in CONTROL_BONES:
        bone=bones[name]
        bone.location=(0,0,0);bone.rotation_mode='XYZ'
        bone.rotation_euler=(0,0,0);bone.scale=(1,1,1)
    closed=clamp(controls.get('lipClose',0))
    opened=clamp(controls.get('mouthOpen',0))*(1-closed)
    rounded=clamp(controls.get('lipRound',0))*(1-closed)
    spread=clamp(controls.get('lipSpread',0))*(1-closed)
    dental=clamp(controls.get('lowerLipUp',0))*(1-closed)
    smile=clamp(smile,-1,1)
    bones['MSTR-Jaw'].rotation_euler.x=radians(18)*opened
    bones['MSTR-Mouth'].location.z=.0045*rounded
    bones['MSTR-Mouth'].scale.x=1-.12*rounded
    # /f/: lifting the upper lip exposes upper incisors, while the lower lip
    # rises and retracts to meet them. Merely lifting the lower lip hides /f/.
    bones['MSTR-UpperLip'].location.y=.0020*opened-.0015*closed+.00645*dental
    bones['MSTR-UpperLip'].location.z=.0030*rounded
    bones['MSTR-LowerLip'].location.y=-.0015*opened+.0030*closed+.0046*dental
    bones['MSTR-LowerLip'].location.z=.0030*rounded-.0033*dental
    for side,sign in [('L',1),('R',-1)]:
        corner=bones['ACT-Lips_Corner.'+side]
        corner.location.x=sign*.006*rounded
        corner.location.y=.0050*smile
        corner.location.z=.0090*spread-.0100*rounded+.0025*smile*(1-.6*closed)
    for index,side in enumerate(('L','R')):
        shut=clamp(blink[index])
        bones['ACT-Eyelid_Upper.'+side].location.y=-.04*shut-.0020*max(0,smile)*(1-shut)
        bones['ACT-Eyelid_Lower.'+side].location.y=.003*shut+.0012*max(0,smile)*(1-shut)
        bones['MSTR-Eyebrow.'+side].location.y=.010*clamp(brow[index],-1,1)
    return CONTROL_BONES
