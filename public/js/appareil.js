// Le téléphone utilisé change quelques gestes : installation, applications de navigation.
export const APPAREIL = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone' : 'autre';
