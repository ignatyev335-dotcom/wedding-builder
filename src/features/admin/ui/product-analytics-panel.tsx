import { BarChart3, MousePointerClick, TrendingUp } from "lucide-react";

type ProductAnalyticsPanelProps = {
  usersCount: number;
  sitesCount: number;
  publishedCount: number;
  guestsCount: number;
  ordersCount: number;
  paidOrdersCount: number;
  templatesCount: number;
  tracksCount: number;
  themesCount: number;
};

function percent(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function ProductAnalyticsPanel({
  usersCount,
  sitesCount,
  publishedCount,
  guestsCount,
  ordersCount,
  paidOrdersCount,
  templatesCount,
  tracksCount,
  themesCount,
}: ProductAnalyticsPanelProps) {
  const metrics = [
    {
      label: "Профили",
      value: usersCount,
      helper: "включая анонимные профили",
    },
    {
      label: "Сайты",
      value: sitesCount,
      helper: "у одного владельца может быть несколько сайтов",
    },
    {
      label: "Опубликованные сайты",
      value: publishedCount,
      helper: `${percent(publishedCount, sitesCount)}% от сайтов`,
      width: percent(publishedCount, sitesCount),
    },
    {
      label: "Оплаченные заказы",
      value: paidOrdersCount,
      helper: `${percent(paidOrdersCount, ordersCount)}% от заказов в базе (всего ${ordersCount})`,
      width: percent(paidOrdersCount, ordersCount),
    },
  ];

  return (
    <section className="admin-panel product-analytics-panel">
      <header className="admin-panel-heading">
        <span>
          <BarChart3 size={18} />
        </span>
        <div>
          <small>Продуктовая аналитика</small>
          <h2>Состояние проектов</h2>
          <p>Сводка по записям в базе. Переходы между этапами здесь не отслеживаются.</p>
        </div>
      </header>

      <div className="analytics-funnel">
        {metrics.map((item) => (
          <article key={item.label}>
            <div>
              <strong>{item.label}</strong>
              <span>{item.value}</span>
            </div>
            {item.width !== undefined && (
              <i>
                <b style={{ width: `${item.width}%` }} />
              </i>
            )}
            <small>{item.helper}</small>
          </article>
        ))}
      </div>

      <div className="analytics-signal-grid">
        <SignalCard
          icon={MousePointerClick}
          title="Записи гостей"
          value={guestsCount}
          helper="включая приглашённых без ответа"
        />
        <SignalCard
          icon={TrendingUp}
          title="Наполненность каталога"
          value={templatesCount + tracksCount + themesCount}
          helper={`${templatesCount} текстов · ${tracksCount} треков · ${themesCount} тем`}
        />
        <SignalCard
          icon={BarChart3}
          title="Публикация"
          value={`${percent(publishedCount, sitesCount)}%`}
          helper="доля опубликованных сайтов"
        />
      </div>
    </section>
  );
}

function SignalCard({
  icon: Icon,
  title,
  value,
  helper,
}: {
  icon: typeof BarChart3;
  title: string;
  value: string | number;
  helper: string;
}) {
  return (
    <article>
      <Icon size={18} />
      <small>{title}</small>
      <strong>{value}</strong>
      <p>{helper}</p>
    </article>
  );
}
