import s from './page.module.css'
export default function NotFound() {
  return <main className={s.page}><header className={s.top}>
    <h1>This page is not here any more</h1>
    <p className={s.lead}>Pages made for a visitor go away after 30 days. The rest of the site is still up, and you can make a new one there.</p>
    <p className={s.links}><a href="/">silkepilon.dev</a></p>
  </header></main>
}
