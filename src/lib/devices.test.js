import { describe, expect, it } from 'vitest'
import { audioOf, groupDevices, videoOf } from './devices.js'

describe('dispositivos', () => {
  it('separa cámaras y micrófonos, sin salidas de audio ni repetidos', () => {
    expect(groupDevices([
      { kind: 'videoinput', deviceId: 'v1', label: 'Webcam' },
      { kind: 'videoinput', deviceId: 'v2', label: '' },
      { kind: 'audioinput', deviceId: 'communications', label: 'Comunicaciones' },
      { kind: 'audioinput', deviceId: 'a1', label: 'Diadema' },
      { kind: 'audiooutput', deviceId: 's1', label: 'Bocinas' },
    ])).toEqual({
      video: [{ id: 'v1', label: 'Webcam' }, { id: 'v2', label: 'Cámara 2' }],
      audio: [{ id: 'a1', label: 'Diadema' }],
    })
  })
  it('no los ofrece sin permiso, cuando aún no tienen identificador', () => {
    expect(groupDevices([{ kind: 'videoinput', deviceId: '', label: '' }]).video).toEqual([])
  })
  it('pide la cámara frontal solo si no se eligió otra', () => {
    expect(videoOf().facingMode).toBe('user')
    expect(videoOf({ exact: 'v1' })).not.toHaveProperty('facingMode')
    expect(audioOf({ exact: 'a1' }).deviceId).toEqual({ exact: 'a1' })
  })
})
