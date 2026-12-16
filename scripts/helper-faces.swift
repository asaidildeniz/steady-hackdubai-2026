// Finds the face in each bundled helper photo, on this Mac, with Apple's Vision framework.
// Writes src/components/helperFaces.json: for each photo, the face box as fractions of the image
// (x, y from the top left; w, h), so the card can crop around the whole head instead of the middle.
// Nothing runs on the phone and nothing is sent anywhere. Run again after adding or changing a photo:
//   swift scripts/helper-faces.swift
import AppKit
import Foundation
import Vision

let folder = URL(fileURLWithPath: "assets/images/helpers")
let out = URL(fileURLWithPath: "src/components/helperFaces.json")
let files = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
  .filter { ["jpg", "jpeg", "png"].contains($0.pathExtension.lowercased()) }
  .sorted { $0.lastPathComponent < $1.lastPathComponent }

var faces: [String: [String: NSDecimalNumber]] = [:]
for file in files {
  guard let image = NSImage(contentsOf: file),
    let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil)
  else { continue }
  let request = VNDetectFaceRectanglesRequest()
  try VNImageRequestHandler(cgImage: cg).perform([request])
  // The biggest face is the person; Vision's origin is bottom left, so flip y.
  guard let face = (request.results ?? []).max(by: { $0.boundingBox.width < $1.boundingBox.width }) else {
    print("no face found: \(file.lastPathComponent) (it will be centred)")
    continue
  }
  let b = face.boundingBox
  let r = { (v: Double) in NSDecimalNumber(string: String(format: "%.3f", v)) }
  let key = file.deletingPathExtension().lastPathComponent
  faces[key] = ["x": r(b.minX), "y": r(1 - b.maxY), "w": r(b.width), "h": r(b.height)]
  print("\(key): face from \(r(1 - b.maxY)) to \(r(1 - b.minY)) down the photo")
}
let data = try JSONSerialization.data(withJSONObject: faces, options: [.prettyPrinted, .sortedKeys])
try data.write(to: out)
print("wrote \(out.path)")
