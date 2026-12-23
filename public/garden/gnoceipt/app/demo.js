// Only for the portfolio: Lauren's own code is in script.js, unchanged. The app's server isn't running
// here, so this answers in its place. Nothing leaves the page.
const SAMPLE_SCORE = 9
const realFetch = window.fetch.bind(window)
window.fetch = (url, options) => {
  if (!String(url).startsWith('http://localhost:5001')) return realFetch(url, options)
  return Promise.resolve(new Response(JSON.stringify({ score: SAMPLE_SCORE })))
}
$.ajax = ({ success }) => {
  setTimeout(() => success({ response: "I can't answer in this demo, since the chatbot's server isn't running." }), 600)
}
// clicking the upload box uses a sample receipt, so nobody has to look for one of theirs
document.addEventListener(
  'click',
  async (e) => {
    if (!e.target.closest('#dropArea')) return
    e.stopPropagation()
    e.preventDefault()
    const blob = await (await realFetch('images/receipt.jpg')).blob()
    const files = new DataTransfer()
    files.items.add(new File([blob], 'receipt.jpg', { type: 'image/jpeg' }))
    const input = document.getElementById('fileInput')
    input.files = files.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  },
  true,
)
// the site draws its own cursor, so tell it where the pointer is and whether it's on something to click
if (window.parent !== window && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.documentElement.classList.add('in-site')
  const CLICKS = '.navIcon, #dropArea, #sendButton, #returntoMain'
  addEventListener('mousemove', (e) => {
    window.parent.postMessage({ pointer: [e.clientX, e.clientY], link: !!e.target.closest?.(CLICKS) }, '*')
  })
}
