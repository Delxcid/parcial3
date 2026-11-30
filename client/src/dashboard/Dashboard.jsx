import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/auth/AuthContext';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { ResourceState, useResource } from '@/lib/resource';

const statusConfig = {
  boceto: { label: 'Boceto', summary: 'Bocetos', color: '#82adff' },
  proceso: { label: 'En proceso', summary: 'En proceso', color: '#f9bd6b' },
  terminado: { label: 'Terminado', summary: 'Terminadas', color: '#51d9aa' },
};

const mediumConfig = { count: { label: 'Obras', color: '#c4ea80' } };

function DashboardCharts({ byState, byMedium }) {
  const distribution = Object.entries(statusConfig).map(([key, cfg]) => ({
    key,
    name: cfg.label,
    fill: cfg.color,
    count: byState?.[cfg.label] ?? 0,
  }));

  return (
    <div className="dashboard-charts">
      <div className="panel-card">
        <h2>Distribución por estado</h2>
        <ChartContainer config={statusConfig} className="dashboard-donut">
          <PieChart accessibilityLayer>
            <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
            <Pie
              data={distribution}
              dataKey="count"
              nameKey="name"
              innerRadius="58%"
              outerRadius="88%"
              stroke="none"
              isAnimationActive={false}
            />
          </PieChart>
        </ChartContainer>
        <ul className="dashboard-legend">
          {distribution.map(({ key, name, count, fill }) => (
            <li key={key}>
              <span style={{ backgroundColor: fill }} aria-hidden="true" />
              {name} <strong>{count}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel-card">
        <h2>Obras por técnica</h2>
        <ChartContainer
          config={mediumConfig}
          className="dashboard-bars"
          style={{ height: Math.max(210, (byMedium?.length || 0) * 34 + 44) }}
        >
          <BarChart accessibilityLayer layout="vertical" data={byMedium || []} margin={{ right: 12 }}>
            <CartesianGrid horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: '#a5a7ae' }} />
            <YAxis
              tick={{ fill: '#a5a7ae' }}
              type="category"
              dataKey="name"
              width={120}
              interval={0}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const resource = useResource('/dashboard');
  const { data } = resource;

  return (
    <>
      <p className="eyebrow">DASHBOARD</p>
      <div className="page-heading">
        <h1>Hola, {user.username}.</h1>
        <Link className="btn btn-primary" to="/coleccion">
          Ver mi bitácora
        </Link>
      </div>

      {!data ? (
        <ResourceState resource={resource} />
      ) : data.total === 0 ? (
        <div className="panel-card empty-card">
          <h2>Tu bitácora está vacía</h2>
          <p className="muted">
            Agrega tu primera ilustración, boceto o animación 2D para ver el resumen aquí.
          </p>
          <Link className="btn btn-primary" to="/coleccion/nueva">
            Agregar mi primera obra
          </Link>
        </div>
      ) : (
        <div className="dashboard">
          <section className="dashboard-totals" aria-label="Resumen de la bitácora">
            <div className="panel-card">
              <p className="muted">Total de obras</p>
              <strong>{data.total}</strong>
            </div>
            {Object.entries(statusConfig).map(([key, cfg]) => (
              <div className="panel-card" key={key}>
                <p className="muted">{cfg.summary}</p>
                <strong style={{ color: cfg.color }}>{data.byState?.[cfg.label] ?? 0}</strong>
              </div>
            ))}
          </section>

          <DashboardCharts byState={data.byState} byMedium={data.byMedium} />

          <div className="panel-card">
            <h2>Registros recientes</h2>
            <ul className="recent-list">
              {data.recent.map(({ id, title, state }) => (
                <li key={id}>
                  <Link to={`/coleccion/${id}`}>{title}</Link>
                  <span className="state-badge">{state}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

export default Dashboard;
