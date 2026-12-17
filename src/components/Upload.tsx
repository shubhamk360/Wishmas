import { useState } from 'react'
async function shrink(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8_000_000)
    throw Error()
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 640 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * ratio))
    canvas.height = Math.max(1, Math.round(image.height * ratio))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const jpeg = canvas.toDataURL('image/jpeg', 0.8)
    if (jpeg.length > 450000) throw Error()
    return jpeg
  } finally {
    image.close()
  }
}
export function Upload({
  photo,
  change,
  onBusy,
}: {
  photo: string
  change: (src: string) => void
  onBusy: (value: boolean) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  return (
    <div>
      <label>
        Product photo (optional)
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            e.target.value = ''
            setError(false)
            setBusy(true)
            onBusy(true)
            try {
              change(await shrink(file))
            } catch {
              setError(true)
            } finally {
              setBusy(false)
              onBusy(false)
            }
          }}
        />
      </label>
      {busy && <span role="status">Preparing photo…</span>}
      {error && <p role="alert">Choose a smaller JPEG, PNG or WebP under 8 MB.</p>}
      {photo && (
        <div className="flex items-center gap-4 mt-2">
          <img width="64" src={photo} alt="Uploaded item" />
          <button type="button" className="text-link" onClick={() => change('')}>
            Remove photo
          </button>
        </div>
      )}
    </div>
  )
}

export function Album({
  images,
  change,
  onBusy,
}: {
  images: string[]
  change: (x: string[]) => void
  onBusy: (v: boolean) => void
}) {
  return (
    <div>
      {images.length < 4 && (
        <Upload photo="" change={(src) => change([...images, src])} onBusy={onBusy} />
      )}
      <div className="thumbnails">
        {images.map((src, i) => (
          <div key={i}>
            <button
              type="button"
              aria-pressed={!i}
              onClick={() => change([src, ...images.filter((_, j) => j !== i)])}
            >
              <img src={src} alt={'Set primary ' + (i + 1)} />
            </button>
            <button
              type="button"
              className="text-link block"
              onClick={() => change(images.filter((_, j) => j !== i))}
            >
              Remove photo
            </button>
          </div>
        ))}
      </div>
      <small>Up to four photos. Tap to make one the cover.</small>
    </div>
  )
}
