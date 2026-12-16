import Link from 'next/link'
export default function NotFound() { return <div className="wrap section"><h1 className="page-title">Страницата не е намерена</h1><p className="muted">Може би е преместена.</p><Link href="/" className="btn btn-green">Към началото</Link></div> }
