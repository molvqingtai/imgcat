import { startLocale } from './i18n/locale'
import { injectJsonLd } from './json-ld'
import { isExtension } from './platform'
import './ui/app'

/* The worker only makes sense for the page served over http(s); inside the
   extension the files are already on disk. */
if (!isExtension) {
  injectJsonLd()
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('./sw.js')
  }
}

void startLocale()
