import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
// extract2.swift <pdf> <outroot> <scale>
// One page per denomination: front (landscape, top) and back (upright, below).
// Renders vectorially, finds the two notes, crops each just inside its printed
// edge (anti-aliased edge removed, exact 1.75 : 1 kept) and writes lossless PNGs:
//   <id>/front.png, <id>/back-portrait.png (upright, as designed),
//   <id>/back.png (the same back turned 90° anticlockwise: its orientation on the sheet).
let a = CommandLine.arguments
let doc = CGPDFDocument(URL(fileURLWithPath: a[1]) as CFURL)!
let root = a[2]; let S = CGFloat(Double(a[3])!)
let ids = [1: "gecko", 2: "snake", 3: "thorny", 4: "turtle", 5: "chameleon"]
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
func save(_ img: CGImage, _ path: String) {
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, img, nil); CGImageDestinationFinalize(d)
}
for p in 1...doc.numberOfPages {
  let page = doc.page(at: p)!; let box = page.getBoxRect(.mediaBox)
  let W = Int(box.width*S), H = Int(box.height*S)
  let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W*4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
  ctx.interpolationQuality = .high
  ctx.scaleBy(x: S, y: S); ctx.drawPDFPage(page)
  let img = ctx.makeImage()!
  let buf = ctx.data!.bindMemory(to: UInt8.self, capacity: W*H*4)
  func ink(_ x: Int, _ y: Int) -> Bool { let i = (y*W+x)*4; return buf[i] < 235 || buf[i+1] < 235 || buf[i+2] < 235 }
  var rows = [Bool](repeating: false, count: H)
  for y in 0..<H { var c = 0; var x = 0; while x < W { if ink(x,y) { c += 1 }; x += 4 }; rows[y] = c > 60 }
  var bands: [(Int,Int)] = []; var y = 0
  while y < H { if rows[y] { let s = y; while y < H && rows[y] { y += 1 }; if y - s > 100 { bands.append((s, y)) } } else { y += 1 } }
  let id = ids[p]!
  let dir = "\(root)/\(id)"; try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
  for (k, b) in bands.prefix(2).enumerated() {
    var x0 = W, x1 = 0
    for yy in stride(from: b.0, to: b.1, by: 3) { for x in 0..<W where ink(x,yy) { x0 = min(x0,x); x1 = max(x1,x) } }
    let bw = x1 - x0 + 1, bh = b.1 - b.0
    let inset = Int((1.0 * S).rounded())                       // ~1 pt: the anti-aliased print edge
    var cw = bw - 2*inset, ch = bh - 2*inset
    if cw > ch { ch = min(ch, Int((Double(cw)/1.75).rounded(.down))); cw = Int((Double(ch)*1.75).rounded()) }
    else { cw = min(cw, Int((Double(ch)/1.75).rounded(.down))); ch = Int((Double(cw)*1.75).rounded()) }
    let cx = Double(x0) + Double(bw)/2, cy = Double(b.0) + Double(bh)/2
    let r = CGRect(x: Int((cx - Double(cw)/2).rounded()), y: Int((cy - Double(ch)/2).rounded()), width: cw, height: ch)
    let crop = img.cropping(to: r)!
    print("page \(p) \(id) note \(k+1): ink \(bw)x\(bh) (\(String(format: "%.1f x %.1f pt", Double(bw)/Double(S), Double(bh)/Double(S)))) crop \(cw)x\(ch)")
    if k == 0 { save(crop, "\(dir)/front.png") }
    else {
      save(crop, "\(dir)/back-portrait.png")
      let rc = CGContext(data: nil, width: ch, height: cw, bitsPerComponent: 8, bytesPerRow: ch*4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
      rc.translateBy(x: CGFloat(ch), y: 0); rc.rotate(by: CGFloat.pi/2)          // 90° anticlockwise
      rc.draw(crop, in: CGRect(x: 0, y: 0, width: cw, height: ch))
      save(rc.makeImage()!, "\(dir)/back.png")
    }
  }
}
