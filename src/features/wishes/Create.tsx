import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, useParams, Link } from 'react-router'
import { useBoard } from '../../services/Board'
import { editable } from '../../services/rules'
import { letterSchema } from '../../services/contracts'
import { Card } from '../home/Letters'
import { categories, type Wish } from '../home/board'
import { Album } from '../../components/Upload'
import { product } from '../../services/products'
const form = letterSchema.omit({ targetPaise: true }).extend({
  price: z.string().regex(/^(?:[1-9]\d{0,4}|100000)?$/, 'Enter ₹1 to ₹1,00,000 in whole rupees.'),
})
type Input = z.infer<typeof form>
export function Create() {
  const { id } = useParams(),
    { wishes, mine, received } = useBoard()
  const wish = wishes.find((w) => w.id === id)
  if (id && (!wish || !mine.includes(id) || !editable(wish, received)))
    return (
      <div className="page">
        This letter cannot be edited. <Link to="/dashboard">My Christmas</Link>
      </div>
    )
  return <Editor key={id ?? 'new'} wish={wish} />
}
function Editor({ wish }: { wish?: Wish }) {
  const { profile, api } = useBoard(),
    navigate = useNavigate()
  const [uploading, setUploading] = useState(false)
  const [error, fail] = useState('')
  const {
    register,
    trigger,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Input>({
    resolver: zodResolver(form),
    defaultValues: {
      title: wish?.title ?? '',
      name: wish?.name ?? profile?.name,
      city: wish?.city ?? profile?.city,
      story: wish?.story ?? '',
      category: wish?.category ?? categories[0],
      url: wish?.url ?? '',
      photo: wish?.photo ?? '',
      methods: wish?.methods ?? (wish?.targetPaise === 0 ? ['used'] : wish ? ['group'] : ['direct']),
      photos: wish?.photos ?? [],
      brand: wish?.brand,
      colour: wish?.colour,
      size: wish?.size,
      specs: wish?.specs,
      alternatives: wish?.alternatives,
      price: wish?.targetPaise ? String(wish.targetPaise / 100) : '',
    },
  })
  const v = useWatch({ control })

  const [step, go] = useState(0)
  const [hint, tell] = useState('')
  const headings = [
    'Find your gift',
    'The little details',
    'Dear Santa,',
    'How can Santa help?',
    'Seal your letter',
  ]
  const method = v.methods ?? []
  const price = Number(v.price || 0) * 100
  const steps: (keyof Input)[][] = [
    ['url', 'photo', 'photos'],
    ['title', 'price', 'category', 'brand', 'size', 'colour', 'specs'],
    ['name', 'story', 'city'],
    ['methods'],
  ]
  async function next() {
    fail('')
    if (!(await trigger(steps[step]))) return
    if (step === 3) {
      if (!method.length) return fail('Choose at least one way to receive your gift.')
      if (method.includes('direct') && !v.url)
        return fail('Add a product URL in step one for direct gifting.')
      if (!price && method.some((m) => m !== 'used'))
        return fail('Add a price in step two for new or group gifts.')
    }
    go(step + 1)
  }
  const imported = product(v.url ?? '')
  return (
    <section className="page shell">
      <h1 className="flourish">{wish ? 'Edit your letter' : 'Make a wish'}</h1>
      <div className="compose">
        <form
          noValidate
          className="sheet fields stationery"
          onSubmit={(e) => {
            if (step < 4) {
              e.preventDefault()
              void next()
              return
            }
            void handleSubmit(async (data) => {
              try {
                const id = await api.execute({
                  kind: 'publish',
                  id: wish?.id,
                  version: wish?.version,
                  letter: letterSchema.parse({ ...data, targetPaise: price }),
                })
                navigate('/wish/' + id, { replace: true })
              } catch (err) {
                fail((err as Error).message)
              }
            })(e)
          }}
        >
          <div className="steps">
            {headings.map((h, i) => (
              <button
                type="button"
                key={h}
                aria-label={h}
                disabled={i > step}
                aria-current={step === i ? 'step' : undefined}
                onClick={() => {
                  fail('')
                  go(i)
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <h2>{headings[step]}</h2>
          {step === 0 && (
            <>
              <label>
                Product URL
                <input
                  type="url"
                  {...register('url', { onChange: () => tell('') })}
                  placeholder="Paste a full Amazon India, Flipkart or Myntra link"
                />
              </label>
              <button
                type="button"
                className="text-link"
                onClick={async () => {
                  try {
                    const imported = api.identify
                      ? await api.identify(v.url ?? '')
                      : product(v.url ?? '')
                    tell(
                      imported
                        ? imported.name +
                            ' · ' +
                            imported.id +
                            ' · Catalogue access unavailable. Enter the details manually.'
                        : 'Use a supported HTTPS product link or continue manually.',
                    )
                  } catch {
                    tell('Import unavailable. Enter the details manually.')
                  }
                }}
              >
                Import product details
              </button>
              <p role="status">{hint}</p>
              <small>Skip the link for pre-loved or group-only gifts.</small>
              <Album
                images={[v.photo, ...(v.photos ?? [])].filter(Boolean) as string[]}
                onBusy={setUploading}
                change={(images) => {
                  setValue('photo', images[0] ?? '')
                  setValue('photos', images.slice(1))
                }}
              />
            </>
          )}
          {step === 1 && (
            <>
              <label>
                Product name
                <input {...register('title')} placeholder="A warm cycling jacket" />
              </label>
              <div className="pair">
                <label>
                  Estimated price (₹)
                  <input
                    inputMode="numeric"
                    {...register('price')}
                    placeholder="Optional for pre-loved"
                  />
                </label>
                <label>
                  Category
                  <select {...register('category')}>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Brand
                <input {...register('brand')} />
              </label>
              <div className="pair">
                <label>
                  Size
                  <input {...register('size')} />
                </label>
                <label>
                  Colour
                  <input {...register('colour')} />
                </label>
              </div>
              <label>
                Description, specifications and requirements
                <textarea {...register('specs')} maxLength={400} />
              </label>
              <label className="check">
                <input type="checkbox" {...register('alternatives')} />
                Similar alternatives welcome
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <label>
                Your story
                <textarea
                  className="hand"
                  rows={5}
                  {...register('story')}
                  maxLength={240}
                  placeholder="I cycle to college every morning…"
                />
              </label>
              <small>
                {v.story?.length ?? 0}/240 · Keep personal details private. For a child, a parent or
                guardian must write and receive the gift. Use the adult’s first name. Never include
                a child’s name, location, photo or contact details.
              </small>
              <p className="script">With love,</p>
              <div className="pair">
                <label>
                  First name
                  <input {...register('name')} />
                </label>
                <label>
                  City
                  <input {...register('city')} />
                </label>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              {['Brand-new gift', 'Pre-loved item', 'Group gifting (virtual pledges only)'].map(
                (label, i) => (
                  <label className="check" key={label}>
                    <input
                      type="checkbox"
                      value={['direct', 'used', 'group'][i]}
                      {...register('methods')}
                    />
                    {label}
                  </label>
                ),
              )}
            </>
          )}
          {step === 4 && (
            <>
              <p className="script">Dear Santa,</p>
              <p>{v.story}</p>
              <strong>
                {v.name} · {v.city}
              </strong>
              <p>{[imported?.name, v.brand, v.size, v.colour, v.specs].filter(Boolean).join(' · ')}</p>
              <p>
                Accepted gifts ·{' '}
                {method
                  .map((m) =>
                    m === 'direct' ? 'Brand-new' : m === 'used' ? 'Pre-loved' : 'Virtual pledges',
                  )
                  .join(', ')}
              </p>
              <small>
                Check your postcard before publishing. Leave out names, addresses and contact
                details.
              </small>
            </>
          )}
          {Object.entries(errors).map(([key, e]) => (
            <p role="alert" key={key}>
              {key} — {e.message ?? 'Check this field'}
            </p>
          ))}
          {error && <p role="alert">{error}</p>}
          <div className="row-actions">
            {step > 0 && (
              <button
                className="text-link"
                type="button"
                onClick={() => {
                  fail('')
                  go(step - 1)
                }}
              >
                Back
              </button>
            )}
            <button className="btn red" disabled={isSubmitting || uploading}>
              {step === 4 ? (wish ? 'Save changes' : 'Publish wish') : 'Continue'}
            </button>
          </div>
        </form>
        <aside>
          <h2>Postcard preview</h2>
          <Card
            preview
            wish={{
              id: 'preview',
              art: 6,
              state: 'open',
              title: v.title || 'Your Christmas wish',
              story: v.story || 'Your story goes here…',
              category: v.category ?? categories[0],
              name: v.name || 'Your name',
              city: v.city || 'Your city',
              photo: v.photo,
              photos: v.photos as string[],
              methods: method as Wish['methods'],
              colour: v.colour,
              size: v.size,
              raisedPaise: 0,
              targetPaise: price || 0,
            }}
          />
        </aside>
      </div>
    </section>
  )
}
