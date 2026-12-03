import { Link, useSearchParams } from 'react-router-dom';

import { useCategories, useProducts, useRentals } from '@sepetakhq/storefront-kit/hooks/queries';
import { useConfig } from '@sepetakhq/storefront-kit/config/ConfigProvider';

import ProductCard from '../components/ProductCard.jsx';
import { Tile } from '../components/Tile.jsx';
import { Img, SIZES } from '../ui/Img.jsx';
import { EmptyState, ErrorState, InlineError, ProductGridSkeleton } from '../ui/states.jsx';
import { SORTS, catalogChips, catalogTitle, categorySpec, RENTALS_ID, sectionText, sortOrDefault } from '../lib/copy.js';

/**
 * The design's collections, above the unfiltered catalogue: one tile per
 * category with its picture (or initials), name and material line, each a
 * link to that filter.
 */
function CollectionTiles({ cats }) {
  return (
    <nav aria-label="Koleksi" className="hw-collections hs">
      {cats.map((c) => (
        <Link key={c.key} to={`/katalog?cat=${encodeURIComponent(c.key)}`} className="hw-collection">
          <span className="hw-collection-media">
            <Img
              src={c.image}
              srcSet={c.image_srcset}
              sizes={SIZES.categoryTile}
              alt=""
              ratio="auto"
              radius={0}
              style={{ position: 'absolute', inset: 0 }}
              fallback={<Tile label={c.label} tintKey={c.key} size={22} />}
            />
          </span>
          <span className="hw-collection-body">
            <b>{c.label}</b>
            {categorySpec(c) && <span>{categorySpec(c)}</span>}
          </span>
        </Link>
      ))}
    </nav>
  );
}

/**
 * The catalogue. Every filter lives in the URL -- `cat`, `sale`, `q`,
 * `sort` -- so a filtered page is a link and the back button unwinds it.
 * All four are the API's: `sale=1` asks for `on_sale`, so the promo list is
 * complete on every page rather than whatever the first page happened to hold.
 */
export default function CatalogRoute() {
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat') || '';
  const sort = sortOrDefault(params.get('sort'));
  const sale = params.get('sale') === '1';
  const q = (params.get('q') ?? '').trim();
  // A rent-only shop has no products: point at what it does have.
  const rentalsLink = useRentals().data?.items?.length > 0 && !q;

  const { brand, copy } = useConfig();
  const promoTitle = sectionText(brand.sections, 'promo_title');
  const categories = useCategories();
  const products = useProducts({ cat, sort, q, on_sale: sale ? 1 : undefined });
  const cats = categories.data ?? [];

  const setSort = (value) => {
    const next = new URLSearchParams(params);
    if (value === 'featured') next.delete('sort');
    else next.set('sort', value);
    setParams(next);
  };

  const items = (products.data?.pages ?? []).flatMap((p) => p.products ?? []);
  const filters = { cat, sale, q };
  const title = catalogTitle(filters, cats, promoTitle);
  const chips = catalogChips(cats, filters, sort, promoTitle);
  const filtered = Boolean(cat || sale || q);
  const current = cats.find((c) => c.key === cat);
  const sub = q ? 'Pencarian nama produk' : sale ? sectionText(brand.sections, 'promo_subtitle', copy) : current?.subtitle ?? '';
  const spec = categorySpec(current);

  return (
    <main aria-label="Katalog">
      <section className="hw-pagehead">
        <div className="hw-inner" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <nav aria-label="Breadcrumb" className="hw-crumbs">
            <Link to="/">Beranda</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
          </nav>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 640, minWidth: 0 }}>
              <h1 style={{ overflowWrap: 'anywhere' }}>{title}</h1>
              {sub && <div style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--hw-body)' }}>{sub}</div>}
              {spec && <div style={{ fontSize: 13, color: 'var(--hw-muted-2)' }}>{spec}</div>}
              <span style={{ fontSize: 14, color: 'var(--hw-muted)' }} aria-live="polite">
                {products.isPending ? 'Memuat…' : `${items.length}${products.hasNextPage ? '+' : ''} produk`}
              </span>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--hw-body)', fontWeight: 500 }}>
              <span>Urutkan</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                style={{ height: 40, border: '1px solid var(--hw-line-2)', borderRadius: 8, background: 'var(--hw-white)', padding: '0 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {categories.isError ? (
            <InlineError error={categories.error} onRetry={categories.refetch} />
          ) : (
            // One scrolling row, not a wrapping block: ten categories would
            // otherwise push the products below the fold on a phone.
            <nav aria-label="Kategori" className="hs" style={{ display: 'flex', gap: 8, margin: '0 calc(-1 * var(--hw-gutter))', padding: '2px var(--hw-gutter)' }}>
              {chips.map((c) => (
                <Link key={c.key} to={c.to} className="hw-pill" aria-current={c.current ? 'true' : undefined}>
                  {c.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>

      <section className="hw-wrap" style={{ paddingTop: 32, width: '100%' }}>
        {current?.image && (
          <div className="hw-catbanner">
            <Img src={current.image} srcSet={current.image_srcset} sizes={SIZES.hero} alt="" ratio="auto" radius={0} style={{ position: 'absolute', inset: 0 }} />
          </div>
        )}
        {!filtered && cats.length > 0 && <CollectionTiles cats={cats} />}
        {filtered && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
            <Link to={sort === 'featured' ? '/katalog' : `/katalog?sort=${sort}`} className="hw-pill">
              <span>Hapus filter</span>
              <span aria-hidden="true">×</span>
            </Link>
          </div>
        )}

        {products.isPending ? (
          <ProductGridSkeleton count={8} />
        ) : products.isError ? (
          <ErrorState error={products.error} onRetry={products.refetch} />
        ) : items.length === 0 ? (
          <EmptyState
            title={sale ? 'Belum ada promo saat ini' : 'Belum ada produk yang cocok'}
            body={q ? `Tidak ada produk bernama “${q}”. Coba kata kunci lain atau pilih kategori.` : sale ? 'Promo berikutnya akan muncul di sini.' : 'Coba kategori lain atau lihat semua produk.'}
            action={
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                <Link to="/katalog" className="hw-btn hw-btn-primary">
                  Lihat semua produk
                </Link>
                {rentalsLink && (
                  <Link to={`/#${RENTALS_ID}`} className="hw-btn hw-btn-outline">
                    {sectionText(brand.sections, 'rentals_title')}
                  </Link>
                )}
              </div>
            }
          />
        ) : (
          <>
            <div className="hw-grid">
              {items.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            {products.hasNextPage && (
              <div style={{ textAlign: 'center', marginTop: 28 }}>
                <button type="button" className="hw-btn hw-btn-outline" disabled={products.isFetchingNextPage} onClick={() => products.fetchNextPage()}>
                  {products.isFetchingNextPage ? 'Memuat…' : 'Muat lagi'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
