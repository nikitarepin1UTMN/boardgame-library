import Link from "next/link";

export default function NotFound() {
  return (
    <div className="narrow">
      <h1>Записи с таким номером нет</h1>
      <p className="lead">Проверьте адрес или найдите нужное в журнале.</p>
      <Link href="/desk/journal" className="btn btn-main">
        Открыть журнал
      </Link>
    </div>
  );
}
