export default function BuilderLoading() {
  return (
    <main className="constructor-loading" aria-busy="true">
      <span className="brand">пара зовёт</span>
      <div className="loading-spinner" />
      <p>Бережно открываем конструктор...</p>
    </main>
  );
}
