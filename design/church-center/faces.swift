// Face finder for the Church Center graphics (macOS only, no installs: Apple Vision).
//
//   swift design/church-center/faces.swift <image> [<image> …] > design/church-center/faces.json
//
// Prints JSON: { "<path>": { "w": px, "h": px, "faces": [[x, y, w, h], …] } }
// with face boxes in pixels from the top-left. render.cjs reads faces.json to
// frame every photo on the people (all faces centered in the visible part,
// with headroom) instead of a fixed center crop. Re-run when photos change
// (render.cjs tells you which photos are missing from faces.json).
import Foundation
import Vision
import AppKit

var out: [String: Any] = [:]
for path in CommandLine.arguments.dropFirst() {
  guard let img = NSImage(contentsOfFile: path),
        let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let w = cg.width, h = cg.height
  let req = VNDetectFaceRectanglesRequest()
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
  let faces = (req.results ?? []).map { f -> [Int] in
    let b = f.boundingBox  // normalized, origin bottom-left
    return [Int(b.minX * Double(w)), Int((1 - b.maxY) * Double(h)), Int(b.width * Double(w)), Int(b.height * Double(h))]
  }
  out[path] = ["w": w, "h": h, "faces": faces]
}
let data = try JSONSerialization.data(withJSONObject: out, options: [.prettyPrinted, .sortedKeys])
print(String(data: data, encoding: .utf8)!)
