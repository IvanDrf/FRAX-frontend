import {cleanupOutdatedCaches, matchPrecache, precacheAndRoute} from 'workbox-precaching'
import {registerRoute} from 'workbox-routing'
import {createPartialResponse} from 'workbox-range-requests'

// Mobile players seek within the cached video using HTTP Range requests.
registerRoute(
  ({request}) => request.destination === 'video' && request.headers.has('range'),
  async ({request}) => {
    const cached = await matchPrecache(request.url)
    return cached ? createPartialResponse(request, cached) : fetch(request)
  },
)

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
