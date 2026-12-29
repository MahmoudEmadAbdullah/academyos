import struct
import zlib

PX = 6
MARGIN = 40


def render(geometry, page, bits, marks, essay=(), upside_down=False, name=False):
    width = int(geometry['pageWidth'] * PX) + 2 * MARGIN
    height = int(geometry['pageHeight'] * PX) + 2 * MARGIN
    img = bytearray([110]) * (width * height)
    for y in range(MARGIN, height - MARGIN):
        img[y * width + MARGIN:y * width + width - MARGIN] = bytes([236]) * (width - 2 * MARGIN)

    def box(x, y, w, h, value=25):
        x0, y0 = MARGIN + int(x * PX), MARGIN + int(y * PX)
        x1, y1 = MARGIN + int((x + w) * PX), MARGIN + int((y + h) * PX)
        for yy in range(y0, y1):
            img[yy * width + x0:yy * width + x1] = bytes([value]) * (x1 - x0)

    def disk(cx, cy, r, ring=False):
        for yy in range(int((cy - r - 0.5) * PX), int((cy + r + 0.5) * PX) + 1):
            for xx in range(int((cx - r - 0.5) * PX), int((cx + r + 0.5) * PX) + 1):
                d = (((xx + 0.5) / PX - cx) ** 2 + ((yy + 0.5) / PX - cy) ** 2) ** 0.5
                if (abs(d - r) < 0.2) if ring else (d <= r * 0.85):
                    img[(MARGIN + yy) * width + MARGIN + xx] = 30

    half = geometry['markerSize'] / 2
    for marker in geometry['markers']:
        box(marker['x'] - half, marker['y'] - half, geometry['markerSize'], geometry['markerSize'])
    for cell, bit in zip(geometry['codeCells'], bits):
        if bit:
            box(cell['x'], cell['y'], cell['w'], cell['h'])
    for row in page['bubbles']:
        for i, choice in enumerate(row['choices']):
            disk(choice['cx'], choice['cy'], geometry['bubbleRadius'], ring=True)
            if i in marks.get(row['question'], ()):
                disk(choice['cx'], choice['cy'], geometry['bubbleRadius'])
    for b in page['boxes']:
        for edge in ((b['x'], b['y'], b['w'], 0.3), (b['x'], b['y'] + b['h'], b['w'], 0.3),
                     (b['x'], b['y'], 0.3, b['h']), (b['x'] + b['w'], b['y'], 0.3, b['h'])):
            box(*edge)
        if b['question'] in essay:
            for line in range(3):
                box(b['x'] + 10 + line * 7, b['y'] + 4 + line * 7, 90 - line * 20, 1.2, 40)

    if name:
        nb = geometry['nameBox']
        box(nb['x'] + 8, nb['y'] + 4, nb['w'] - 20, 1.2, 40)

    rows = [bytes(img[y * width:(y + 1) * width]) for y in range(height)]
    if upside_down:
        rows = [row[::-1] for row in reversed(rows)]
    return png(width, height, rows)


def png(width, height, rows):
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)
    raw = b''.join(b'\x00' + row for row in rows)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))


