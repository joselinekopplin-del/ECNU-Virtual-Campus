from places import *
from grounds import *
from PIL import Image, ImageDraw, ImageFont
import sys


def draw(bbox, n, scale=3):
    xmin, zmin, xmax, zmax = bbox
    img = Image.new("RGB", (int((xmax - xmin) * scale), int((zmax - zmin) * scale)), "#f7f5e8")
    draw = ImageDraw.Draw(img, "RGBA")
    f = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 13)

    def pt(x):
        return (int((x[0] - xmin) * scale), int((x[1] - zmin) * scale))

    def land(geom, col):
        for a in pieces(geom):
            draw.polygon([pt(p) for p in a.exterior.coords], fill=col)
            for v in a.interiors:
                draw.polygon([pt(p) for p in v.coords], fill="#f7f5e8")

    land(campus, "#ecf5da")
    land(sport, "#a6be95")
    land(water, "#86c2df")
    for k, v in groups.items():
        land(v, "#aaa199")
        draw.text(
            pt(v.centroid.coords[0]),
            next(u["name"] for u in b if u["id"] == k),
            font=f,
            anchor="mm",
            fill="#222",
        )
    for q in decks:
        land(deckPoly(q), "#e5b076")
    for q in roads:
        p = [pt(v) for v in q["p"]]
        draw.line(
            p,
            fill=(217, 134, 90, 150) if q["walk"] else (159, 158, 150, 190),
            width=int(scale * q["width"]),
            joint="curve",
        )
        draw.line(p, fill="#815e54" if q["source"] == "OSM" else "#ae1045", width=2, joint="curve")
        if q["source"] != "OSM":
            draw.text(p[0], q["id"], anchor="lm", font=f, fill="#80202f")
    step = 20 if scale >= 2 else 50
    for x in range(xmin, xmax, step):
        draw.line([pt((x, zmin)), pt((x, zmax))], fill=(10, 20, 40, 45))
        draw.text(pt((x, zmin + 4)), str(x), font=f, anchor="mm", fill="#602761")
        draw.text(pt((x, zmax - 4)), str(x), font=f, anchor="mm", fill="#602761")
    for z in range(zmin, zmax, step):
        draw.line([pt((xmin, z)), pt((xmax, z))], fill=(10, 20, 40, 45))
        draw.text(pt((xmin + 1, z)), str(z), font=f, anchor="lm", fill="#602761")
        draw.text(pt((xmax - 1, z)), str(z), font=f, anchor="rm", fill="#602761")
    if graph:
        for q in graph:
            draw.line([pt(a) for a in q.coords], fill="#166c85", width=2)
    img.save(".tmp/" + n + ".png")


if __name__ == "__main__":
    b, groups, gs, records = build()
    blocked = unary_union(list(groups.values()))
    water = water_shapes()
    fields, sport = field_data()
    roads, decks, rails = road_data(water, blocked)
    graph = []
    if "--net" in sys.argv:
        gg = read("public/data/navigation.json")
        graph = [LineString([gg["nodes"][i], gg["nodes"][j]]) for i, j in gg["edges"]]
    draw([300, -520, 780, -140], "grad", 2.4)
    draw([-300, 90, 20, 330], "lib", 3)
    draw([-750, -550, -390, -330], "dorm", 2.5)
    draw([-540, -390, 120, -160], "lab", 2)
    draw([-800, -800, 800, 800], "overall", 1)
    draw([-330, 390, 260, 710], "south", 2)
    draw([-530, 200, -300, 420], "west", 3)
