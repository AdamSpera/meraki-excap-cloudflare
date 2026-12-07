// Sends the guest to Meraki's grant URL, which opens the network for their device.

const params = new URLSearchParams(location.search)
const notice = document.querySelector('.notice')

function grantUrl() {
  let url
  try {
    url = new URL(params.get('base_grant_url'))
  } catch {
    return null
  }
  // Accept only Meraki's grant hosts, so nobody can use this page to send guests to another site.
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.endsWith('.network-auth.com')) return null
  const next = params.get('user_continue_url')
  if (next) url.searchParams.set('continue_url', next)
  return url
}

// A custom page needs a <form> and can add a <p class="notice" hidden> for the message.
document.querySelector('form').addEventListener('submit', (event) => {
  event.preventDefault()
  const url = grantUrl()
  if (url) {
    location.href = url
    return
  }
  if (!notice) return
  notice.textContent = 'This page can only connect you when the Wi-Fi network opens it. Join the guest network and try again.'
  notice.hidden = false
})
