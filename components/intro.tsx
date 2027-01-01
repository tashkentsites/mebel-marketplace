/* Буквы из app/brand/logo.svg, каждая отдельно, чтобы вставали по очереди */
const LETTERS = [
  'M15.93 -29.25 30.83 -4.68 45.73 -29.25 49.06 0H59.04L51.76 -52.92L30.83 -19.73L9.9 -52.92L2.62 0H12.6Z',
  'M82.22 0H107.63V-8.2H82.22ZM82.22 -42.2H107.63V-50.4H82.22ZM82.22 -22.81H106.19V-30.88H82.22ZM76.13 -50.4V0H85.47V-50.4Z',
  'M134.16 -25.74H143.07Q147.99 -25.74 151.72 -27.13Q155.46 -28.51 157.59 -31.2Q159.72 -33.89 159.72 -37.67Q159.72 -41.99 157.59 -44.8Q155.46 -47.61 151.72 -49.01Q147.99 -50.4 143.07 -50.4H126.89V0H144.05Q149.58 0 153.75 -1.53Q157.91 -3.06 160.25 -6.25Q162.6 -9.43 162.6 -14.43Q162.6 -18.09 161.08 -20.72Q159.57 -23.36 156.96 -25.04Q154.35 -26.73 151.03 -27.53Q147.72 -28.34 144.05 -28.34H134.16V-23.08H143.27Q145.34 -23.08 147.06 -22.63Q148.78 -22.19 150.06 -21.26Q151.34 -20.33 152.05 -18.9Q152.75 -17.48 152.75 -15.56Q152.75 -12.85 151.51 -11.12Q150.27 -9.4 148.14 -8.56Q146 -7.71 143.27 -7.71H136.49V-42.69H142.3Q145.73 -42.69 147.8 -41.09Q149.87 -39.5 149.87 -36.49Q149.87 -34.5 148.92 -33.1Q147.98 -31.7 146.27 -30.97Q144.56 -30.23 142.3 -30.23H134.16Z',
  'M186.55 0H211.96V-8.2H186.55ZM186.55 -42.2H211.96V-50.4H186.55ZM186.55 -22.81H210.52V-30.88H186.55ZM180.46 -50.4V0H189.8V-50.4Z',
  'M231.22 -50.4V0H260.87V-8.46H240.81V-50.4Z',
]

/**
 * Интро при запуске. Кресло рисуется одной линией, подпрыгивает, садится на
 * место и обивается тканью. Рядом встают буквы MEBEL. Всё это нарисовано на
 * дверях шкафа-купе: двери разъезжаются, и за ними уже готовая страница.
 *
 * Это не пауза. Страница в это время грузится: готова — открываем, не готова —
 * ждём, но не дольше 2,4 секунды. Коснулись экрана — открываем сразу.
 *
 * Показываем один раз за запуск. В установленном приложении — на любой
 * странице, в браузере — только на главной: человек, который пришёл по ссылке
 * на конкретную кухню, должен сразу увидеть кухню.
 *
 * Решает скрипт в браузере, а не сервер: страницы для гостей лежат в общей
 * памяти (worker.ts) и у всех одинаковые. Без скрипта интро просто нет,
 * поэтому Google и люди с отключённой анимацией его не видят.
 */
const START = `(function(){try{
var d=document.documentElement,s=sessionStorage;
if(s.getItem('intro')||location.pathname.indexOf('/tg')===0)return;
var app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
if(!app&&location.pathname!=='/')return;
s.setItem('intro','1');
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
d.setAttribute('data-intro','play');
var t=performance.now(),done=0;
function open(){if(done)return;done=1;d.setAttribute('data-intro','open');setTimeout(function(){d.removeAttribute('data-intro')},850)}
function ready(){setTimeout(open,Math.max(0,1650-(performance.now()-t)))}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
setTimeout(open,2400);
document.querySelector('.intro').addEventListener('pointerdown',open);
}catch(e){document.documentElement.removeAttribute('data-intro')}})()`

/** Рисунок целиком есть на каждой двери, видна только её половина */
function Scene() {
  return (
    <div className="intro-scene">
      <svg className="intro-chair" viewBox="0 4 100 92" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path className="intro-cloth" d="M27 60V28A14 14 0 0 1 41 14H59A14 14 0 0 1 73 28V50A9 9 0 1 1 84 58.5V74H16V58.5A9 9 0 1 1 27 50Z" />
        <path className="intro-line" pathLength={1} d="M27 50V28A14 14 0 0 1 41 14H59A14 14 0 0 1 73 28V50" />
        <path className="intro-line" pathLength={1} d="M27 50A9 9 0 1 0 16 58.5V74H84V58.5A9 9 0 1 0 73 50V60H27V50" />
        <path className="intro-line" pathLength={1} d="M25 74 20 90" />
        <path className="intro-line" pathLength={1} d="M75 74 80 90" />
      </svg>
      <svg className="intro-word" viewBox="0 -54 264 56">
        {LETTERS.map((d, i) => <path key={i} d={d} />)}
      </svg>
    </div>
  )
}

export function Intro() {
  return (
    <>
      <div className="intro" aria-hidden>
        <div className="intro-door"><Scene /></div>
        <div className="intro-door"><Scene /></div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: START }} />
    </>
  )
}
