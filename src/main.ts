import './style.css'
import { CampusApp } from './engine'
import { mount } from './ui'
declare global {
  interface Window {
    __campus?: CampusApp
  }
}
async function start() {
  const loading = document.getElementById('boot')!
  try {
    const app = new CampusApp(document.querySelector('#world')!)
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('inspect')) window.__campus = app
    await app.init((v, t) => {
      loading.querySelector<HTMLElement>('i')!.style.transform = 'scaleX(' + v + ')'
      loading.querySelector('#loading-text')!.textContent = t
    })
    mount(app)
    loading.classList.add('out')
    setTimeout(() => loading.remove(), 500)
  } catch (e) {
    console.error(e)
    loading.innerHTML =
      '<div class="load failed"><strong>三维校园暂时无法加载</strong><span></span><button>重新加载</button></div>'
    loading.querySelector('span')!.textContent =
      String(e).slice(0, 160) + '。请使用项目启动脚本，并确认浏览器启用了 WebGL 2。'
    loading.querySelector('button')!.onclick = () => location.reload()
  }
}
start()
