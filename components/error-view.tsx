"use client";

export function ErrorView({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="plain" role="alert">
      <h1>Не удалось загрузить страницу</h1>
      <p>Сервер или база не ответили. Если вы что-то сохраняли, сначала проверьте, записалось ли это.</p>
      <button className="btn btn-main" onClick={() => retry()}>
        Загрузить ещё раз
      </button>
    </div>
  );
}
