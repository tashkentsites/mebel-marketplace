/**
 * Заставка при запуске: стеклянная капля скользит по синему и проявляет
 * название, потом синее раскрывается кругом, и под ним уже готовая страница.
 *
 * Это не пауза. Страница в это время грузится: готова — открываем, не готова —
 * ждём, но не дольше двух секунд. Коснулись экрана — открываем сразу.
 *
 * Показываем один раз за запуск. В установленном приложении — на любой
 * странице, в браузере — только на главной: человек, который пришёл по ссылке
 * на конкретную кухню, должен сразу увидеть кухню.
 *
 * Решает скрипт в браузере, а не сервер: страницы для гостей лежат в общей
 * памяти (worker.ts) и у всех одинаковые. Без скрипта заставки просто нет,
 * поэтому Google и люди с отключённой анимацией её не видят.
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
function open(){if(done)return;done=1;d.setAttribute('data-intro','open');setTimeout(function(){d.removeAttribute('data-intro')},700)}
function ready(){setTimeout(open,Math.max(0,1150-(performance.now()-t)))}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
setTimeout(open,2000);
document.querySelector('.intro').addEventListener('pointerdown',open);
}catch(e){document.documentElement.removeAttribute('data-intro')}})()`

export function Intro() {
  return (
    <>
      <div className="intro" aria-hidden>
        <div className="intro-word">
          <span className="logo intro-logo" data-theme="dark" />
          <span className="intro-drop" />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: START }} />
    </>
  )
}
