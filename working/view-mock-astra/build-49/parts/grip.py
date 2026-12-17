"""Run python -B grip.py after node export.mjs to draw the left hand on a bat."""
import json
import math

import numpy as np

from view import draw, sheet, triangles, turn


def bat(wrist):
    # Distance from grip center and radius, in meters.
    profile = [(-.075,.021),(-.069,.023),(-.062,.014),(-.048,.0125),
               (.12,.0125),(.34,.016),(.55,.031),(.72,.033),(.755,.030)]
    points, faces = [], []
    tilt = turn('x', math.degrees(math.atan(.13)))
    for along, radius in profile:
        for i in range(12):
            angle = math.tau*i/12
            local = [radius*math.cos(angle),radius*math.sin(angle),along]
            points.append((wrist + [-.0235,-.077,0] + tilt @ local).tolist())
    for k in range(len(profile)-1):
        for i in range(12):
            a, b = 12*k+i, 12*k+(i+1)%12
            faces.append([a,b,b+12,a+12])
    last = len(points)-12
    for i in range(1,11):
        faces.extend([[0,i+1,i], [last,last+i,last+i+1]])
    return {'joint':'wrist.L','surfaces':[{'color':'wood','points':points,'faces':faces}]}


if __name__ == '__main__':
    with open('out/parts.json') as source:
        player = json.load(source)['athlete']
    pose = {}
    for finger, bends in [('index',(-63,-53,-51)), ('middle',(-72,-42,-64)),
                          ('ring',(-70,-31,-69)), ('pinky',(-57,-25,-55))]:
        for i, bend in enumerate(bends, 1):
            pose[f'{finger}{i}.L'] = [('z',bend)]
    for i, angles in enumerate([(-3,-6,-10),(25,-25,-16),(24,3,25)], 1):
        pose[f'thumb{i}.L'] = list(zip('xyz',angles))

    wrist = np.array(player['joints']['wrist.L'])
    player['pieces']['bat'] = bat(wrist)
    names = [n for n in player['pieces'] if n.endswith('.L') and
             n.split('.')[0] not in ('thigh','shin')] + ['bat']
    tris, colors = triangles(player,names,pose)
    def photo(yaw, elevation, roll, focus=None, span=None):
        view = turn('z',roll) @ turn('x',elevation) @ turn('y',yaw)
        model = (tris-wrist) @ view.T
        if focus is None:
            low, high = model.min((0,1)), model.max((0,1))
            model -= (low+high)/2
            span = 1.10*max(high-low)
        else:
            model -= view @ focus
        return draw(model,colors,0,[0,0,0],span)

    grip = [-.014,-.067,0]
    sheet([[photo(78,-20,27,grip,.171), photo(-115,-55,-18,grip,.18),
            photo(86,0,38)]], 'out/grip.png')
