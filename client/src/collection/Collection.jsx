import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { ResourceState, useResource } from '@/lib/resource';
import { api } from '@/lib/api';

const filterKeys = ['q', 'medium', 'style', 'state'];
const states = ['Boceto', 'En proceso', 'Terminado'];

function CollectionFilters({ params, apply, clear }) {
  const catalogs = useResource('/catalogs');
  if (!catalogs.data) return <ResourceState resource={catalogs} />;

  const selects = [
    ['medium', 'Técnica', catalogs.data.mediums],
    ['style', 'Estilo', catalogs.data.styles],
    ['state', 'Estado', states.map((name) => ({ id: name, name }))],
  ];

  return (
    <form
      className="collection-filters"
      aria-label="Explorar bitácora"
      onSubmit={(e) => {
        e.preventDefault();
        apply(new FormData(e.currentTarget));
      }}
    >
      <label>
        Buscar por título
        <input
          type="search"
          name="q"
          placeholder="Ej. Boceto anime, capa 14..."
          maxLength={120}
          defaultValue={params.get('q') || ''}
        />
      </label>

      {selects.map(([key, label, options]) => (
        <label key={key}>
          {label}
          <select name={key} defaultValue={params.get(key) || ''}>
            <option value="">Cualquiera</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
        </label>
      ))}

      <div className="filter-actions">
        <button type="submit" className="btn btn-primary">
          Aplicar filtros
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={(e) => {
            e.currentTarget.form.reset();
            clear();
          }}
        >
          Limpiar
        </button>
      </div>
    </form>
  );
}

export function Collection() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();

  const selected = new URLSearchParams();
  for (const key of filterKeys) {
    if (params.get(key)) selected.set(key, params.get(key));
  }

  const query = new URLSearchParams(selected);
  query.set('page', params.get('page') || '1');

  const resource = useResource(`/artworks?${query}`);
  const filtered = selected.size > 0;

  function apply(formData) {
    const next = new URLSearchParams();
    for (const key of filterKeys) {
      const val = String(formData.get(key) || '').trim();
      if (val) next.set(key, val);
    }
    setParams(next);
  }

  function goToPage(page) {
    const next = new URLSearchParams(selected);
    next.set('page', String(page));
    setParams(next);
  }

  return (
    <>
      <p className="eyebrow">TUS OBRAS / TU PROCESO</p>
      <div className="page-heading">
        <h1>Mi bitácora</h1>
        <Link className="btn btn-primary" to="/coleccion/nueva">
          Agregar obra
        </Link>
      </div>

      <CollectionFilters
        key={selected.toString()}
        params={selected}
        apply={apply}
        clear={() => setParams({})}
      />

      {location.state?.message && (
        <p role="status" className="success">
          {location.state.message}
        </p>
      )}

      {!resource.data ? (
        <ResourceState resource={resource} />
      ) : (
        <>
          <p className="muted">
            {resource.data.total} {resource.data.total === 1 ? 'obra' : 'obras'}{' '}
            {filtered
              ? resource.data.total === 1
                ? 'encontrada'
                : 'encontradas'
              : 'en tu bitácora'}
          </p>

          {resource.data.items.length === 0 ? (
            <div className="panel-card empty-card">
              <h2>
                {resource.data.total
                  ? 'No hay registros en esta página'
                  : filtered
                    ? 'Sin coincidencias'
                    : 'Tu primer boceto está por llegar'}
              </h2>
              <p className="muted">
                {resource.data.total
                  ? 'Vuelve a la primera página para consultar tus obras.'
                  : filtered
                    ? 'Prueba con otro título o limpia los filtros.'
                    : 'Registra una ilustración, animación 2D o pintura para empezar.'}
              </p>
              {resource.data.total ? (
                <button type="button" className="btn btn-primary" onClick={() => goToPage(1)}>
                  Primera página
                </button>
              ) : filtered ? (
                <button type="button" className="btn btn-primary" onClick={() => setParams({})}>
                  Quitar filtros
                </button>
              ) : (
                <Link className="btn btn-primary" to="/coleccion/nueva">
                  Agregar mi primera obra
                </Link>
              )}
            </div>
          ) : (
            <div className="collection-grid">
              {resource.data.items.map((item) => (
                <Link className="item-card" to={`/coleccion/${item.id}`} key={item.id}>
                  <span className="state-badge">{item.state}</span>
                  <h2>{item.title}</h2>
                  <p className="muted">
                    {item.medium?.name} · {item.style?.name}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {resource.data.pages > 1 && (
            <div className="pagination" aria-label="Páginas de la bitácora">
              <button
                type="button"
                className="btn btn-outline"
                disabled={resource.data.page <= 1}
                onClick={() => goToPage(resource.data.page - 1)}
              >
                Anterior
              </button>
              <span>
                Página {resource.data.page} de {resource.data.pages}
              </span>
              <button
                type="button"
                className="btn btn-outline"
                disabled={resource.data.page >= resource.data.pages}
                onClick={() => goToPage(resource.data.page + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function ArtworkDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const resource = useResource(`/artworks/${id}`);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api(`/artworks/${id}`, { method: 'DELETE' });
      navigate('/coleccion', { replace: true, state: { message: 'Obra eliminada.' } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!resource.data) return <ResourceState resource={resource} />;
  const item = resource.data.artwork;

  return (
    <>
      <Link className="text-link" to="/coleccion">
        Volver a mi bitácora
      </Link>
      {location.state?.message && (
        <p role="status" className="success">
          {location.state.message}
        </p>
      )}
      <section className="panel-card detail-box">
        <p className="eyebrow">DETALLE DE LA OBRA</p>
        <h1>{item.title}</h1>
        <span className="state-badge">{item.state}</span>

        <dl>
          <dt>Técnica</dt>
          <dd>{item.medium?.name}</dd>
          <dt>Estilo</dt>
          <dd>{item.style?.name}</dd>
          <dt>Descripción</dt>
          <dd>{item.description || 'Sin descripción.'}</dd>
          <dt>Notas (capas, pinceles, tiempos)</dt>
          <dd>{item.notes || 'Sin notas.'}</dd>
        </dl>

        {item.tags?.length > 0 && (
          <div className="tags">
            {item.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        )}

        {item.youtubeId && (
          <div className="video-wrap">
            <h2>Timelapse / Referencia</h2>
            <iframe
              className="youtube-player"
              title={`Video de ${item.title}`}
              src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}`}
              loading="lazy"
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        <div className="actions">
          <Link className="btn btn-primary" to={`/coleccion/${id}/editar`}>
            Editar obra
          </Link>
          <button type="button" className="btn btn-outline" onClick={() => setConfirming(true)}>
            Eliminar obra
          </button>
        </div>

        {confirming && (
          <div className="delete-confirmation" role="region" aria-label="Confirmar eliminación">
            <h2>¿Eliminar esta obra?</h2>
            <p>Se eliminará «{item.title}». Esta acción no se puede deshacer.</p>
            <div className="actions">
              <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>
                {busy ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => {
                  setConfirming(false);
                  setError('');
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </section>
    </>
  );
}

export function ArtworkFormPage() {
  const { id } = useParams();
  const options = useResource('/catalogs');
  const record = useResource(id ? `/artworks/${id}` : null);
  if (!options.data) return <ResourceState resource={options} />;
  if (id && !record.data) return <ResourceState resource={record} />;
  return (
    <ArtworkForm
      key={id || 'new'}
      id={id}
      catalogs={options.data}
      initial={id ? record.data.artwork : null}
    />
  );
}

function ArtworkForm({ id, catalogs, initial }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(', '));
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(e.currentTarget);
    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const body = {
      title: String(form.get('title') || '').trim(),
      medium: String(form.get('medium') || ''),
      style: String(form.get('style') || ''),
      state: String(form.get('state') || 'Boceto'),
      description: String(form.get('description') || '').trim(),
      notes: String(form.get('notes') || '').trim(),
      youtubeUrl: String(form.get('youtubeUrl') || '').trim(),
      tags: parsedTags,
    };

    try {
      const result = await api(id ? `/artworks/${id}` : '/artworks', {
        method: id ? 'PUT' : 'POST',
        body,
      });
      navigate(`/coleccion/${result.artwork.id}`, {
        replace: true,
        state: { message: id ? 'Obra actualizada.' : 'Obra guardada.' },
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <p className="eyebrow">TU PRÓXIMA PIEZA</p>
      <h1>{id ? 'Editar obra' : 'Agregar obra'}</h1>
      <form className="item-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          <div className="field">
            <label htmlFor="title">Título</label>
            <input
              id="title"
              name="title"
              required
              maxLength={120}
              defaultValue={initial?.title || ''}
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="medium">Técnica</label>
              <select id="medium" name="medium" required defaultValue={initial?.medium?.id || ''}>
                <option value="" disabled>
                  Selecciona una técnica
                </option>
                {catalogs.mediums.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="style">Estilo</label>
              <select id="style" name="style" required defaultValue={initial?.style?.id || ''}>
                <option value="" disabled>
                  Selecciona un estilo
                </option>
                {catalogs.styles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="state">Estado</label>
            <select id="state" name="state" defaultValue={initial?.state || 'Boceto'} required>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="description">Descripción (opcional)</label>
            <textarea
              id="description"
              name="description"
              maxLength={1000}
              rows={3}
              defaultValue={initial?.description || ''}
            />
          </div>

          <div className="field">
            <label htmlFor="notes">Notas de proceso (opcional)</label>
            <textarea
              id="notes"
              name="notes"
              maxLength={1000}
              rows={3}
              defaultValue={initial?.notes || ''}
            />
          </div>

          <div className="field">
            <label htmlFor="tags">Etiquetas separadas por coma (opcional)</label>
            <input
              id="tags"
              name="tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="krita, 14 capas, anime"
            />
          </div>

          <div className="field">
            <label htmlFor="youtubeUrl">Enlace de YouTube (opcional)</label>
            <input
              id="youtubeUrl"
              name="youtubeUrl"
              type="url"
              maxLength={300}
              placeholder="https://www.youtube.com/watch?v=..."
              defaultValue={
                initial?.youtubeId ? `https://www.youtube.com/watch?v=${initial.youtubeId}` : ''
              }
            />
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        <div className="actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar obra'}
          </button>
          <Link className="btn btn-outline" to={id ? `/coleccion/${id}` : '/coleccion'}>
            Cancelar
          </Link>
        </div>
      </form>
    </>
  );
}
