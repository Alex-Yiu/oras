import { describe, expect, it } from 'vitest'
import { inAppName, iosBrowser, safariLink } from './install'

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'
const MESSENGER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/MessengerForiOS;FBAV/485.0.0.40.109;FBBV/663283383;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]'
const FACEBOOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/490.0.0.52.107;FBBV/668455720;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]'
const WEBVIEW = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'

describe('iPhone browser detection', () => {
  it('knows Safari, Chrome and in-app browsers apart', () => {
    expect(iosBrowser(SAFARI)).toBe('safari')
    expect(iosBrowser(CHROME)).toBe('other')
    expect(iosBrowser(MESSENGER)).toBe('inapp')
    expect(iosBrowser(FACEBOOK)).toBe('inapp')
    expect(iosBrowser(WEBVIEW)).toBe('inapp')
  })
  it('names the app the student is in', () => {
    expect(inAppName(MESSENGER)).toBe('Messenger')
    expect(inAppName(FACEBOOK)).toBe('Facebook')
    expect(inAppName(WEBVIEW)).toBe('this app')
  })
  it('builds the open-in-Safari link', () => {
    expect(safariLink('https://oras-dtr.vercel.app/')).toBe('x-safari-https://oras-dtr.vercel.app/')
  })
})
