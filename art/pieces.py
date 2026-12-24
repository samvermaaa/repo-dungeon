"""The art library. Every piece is built once, at the origin; the game arranges them into rooms.

blender --background --factory-startup --python art/pieces.py -- game/assets
Writes pieces.bin (12 bytes per vertex: position int16 x3, normal int8 x3, ramp uint8, shade int8, flag uint8)
and pieces.json. Faces name a colour ramp instead of a colour, so rooms can recolour them.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import forest  # noqa: E402
import heroes  # noqa: E402
import places  # noqa: E402
import shapes  # noqa: E402

heroes.build()
forest.build()
places.build()
shapes.export()
