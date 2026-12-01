'use client'

import { useCallback, useEffect, useState } from 'react'
import { ImagePlus, X, Loader2, Camera } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/hooks/useAuth'
import { uploadToCloudinary } from '@/lib/uploadToCloudinary'
import { capturePhoto, isCameraAvailable } from '@/lib/capturePhoto'

export default function ImageUpload({ images, onChange, maxImages = 5 }) {
  const { token, sessionExpired } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress]   = useState(0)
  const [dragOver, setDragOver]   = useState(false)
  const [hasCamera, setHasCamera] = useState(false)

  // Only show the camera button inside the native app.
  useEffect(() => { isCameraAvailable().then(setHasCamera) }, [])

  const handleFiles = useCallback(async (files) => {
    const remaining = maxImages - images.length
    const picked    = Array.from(files).slice(0, remaining)

    // Client-side guardrails (Cloudinary also enforces its own limits)
    const allowed  = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    const toUpload = picked.filter((file) => {
      if (!allowed.includes(file.type)) { alert(`"${file.name}" — use JPEG, PNG or WebP`); return false }
      if (file.size > 10 * 1024 * 1024)  { alert(`"${file.name}" is too large — max 10 MB`); return false }
      return true
    })
    if (!toUpload.length) return

    setUploading(true)
    setProgress(0)

    // Track per-file progress and show the overall average across the batch.
    const parts  = new Array(toUpload.length).fill(0)
    const errors = []
    let unauthorized = false
    const results = await Promise.all(
      toUpload.map(async (file, i) => {
        try {
          const r = await uploadToCloudinary(file, {
            type: 'image',
            token,
            onProgress: (p) => {
              parts[i] = p
              setProgress(Math.round(parts.reduce((a, b) => a + b, 0) / parts.length))
            },
          })
          // _new marks images uploaded this session, so removing them also
          // deletes from Cloudinary (existing listing images are left alone).
          return r ? { ...r, _new: true } : null
        } catch (e) {
          if (e.code === 'UNAUTHORIZED') unauthorized = true
          errors.push(e.message || 'Upload failed')
          return null
        }
      })
    )
    const valid = results.filter(Boolean)

    // Session died — log out and send them to sign in rather than showing a
    // confusing "Unauthorized" while the UI still looks logged in.
    if (unauthorized) {
      setUploading(false)
      setProgress(0)
      sessionExpired()
      return
    }

    if (errors.length) {
      const failed = errors.length
      // Show the actual reason (rate limit, Cloudinary error, network, …)
      alert(`${failed} image${failed > 1 ? 's' : ''} failed: ${errors[0]}`)
    }
    onChange([...images, ...valid])
    setUploading(false)
    setProgress(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, maxImages, onChange, token, sessionExpired])

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  function removeImage(index) {
    const img = images[index]
    onChange(images.filter((_, i) => i !== index))
    // Only delete from Cloudinary if it was uploaded in this session (not a
    // saved listing image — that could break the listing if the edit is cancelled).
    if (img?._new && img.publicId) {
      fetch('/api/upload/delete', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body:    JSON.stringify({ publicId: img.publicId, resourceType: 'image' }),
      }).catch(() => {})
    }
  }

  // Take a photo with the device camera, then send it through the same
  // validation + upload path as a picked file.
  async function handleTakePhoto() {
    if (uploading || images.length >= maxImages) return
    try {
      const file = await capturePhoto()
      if (file) await handleFiles([file])
    } catch (e) {
      // User cancelling the camera throws — ignore that, report anything else.
      const msg = String(e?.message || '')
      if (!/cancel/i.test(msg)) alert(msg || 'Could not open the camera')
    }
  }

  return (
    <div className="space-y-3">
      {hasCamera && images.length < maxImages && (
        <button
          type="button"
          onClick={handleTakePhoto}
          disabled={uploading}
          className="flex items-center justify-center gap-2 w-full py-3 bg-gem-600 hover:bg-gem-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Camera size={17} /> Take photo
        </button>
      )}

      {images.length < maxImages && (
        <label
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
            dragOver
              ? 'border-gem-400 bg-gem-50'
              : 'border-gray-300 bg-gray-50 hover:border-gem-400 hover:bg-gem-50'
          }`}
        >
          <input type="file" className="hidden" accept="image/*" multiple
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            disabled={uploading}
          />
          {uploading ? (
            <div className="w-full px-6 flex flex-col items-center">
              <Loader2 size={24} className="text-gem-500 animate-spin mb-2" />
              <span className="text-sm text-gray-600 font-medium">Uploading… {progress}%</span>
              <div className="w-full max-w-xs h-1.5 bg-gray-200 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-gem-500 transition-all duration-200" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <>
              <ImagePlus size={24} className="text-gray-400 mb-2" />
              <span className="text-sm text-gray-600 font-medium">Drop images or click to upload</span>
              <span className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP · Max 10 MB · {images.length}/{maxImages}</span>
            </>
          )}
        </label>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {images.map((img, index) => (
            <div key={index} className="relative aspect-square rounded-lg overflow-hidden group">
              <Image src={img.url} alt={`Upload ${index + 1}`} fill sizes="(max-width: 640px) 33vw, 20vw" className="object-cover" />
              <button type="button" onClick={() => removeImage(index)}
                className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={10} />
              </button>
              {index === 0 && (
                <span className="absolute bottom-1 left-1 text-xs bg-black/60 text-white px-1.5 py-0.5 rounded">
                  Main
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
