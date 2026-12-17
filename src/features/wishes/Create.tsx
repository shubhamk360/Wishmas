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
import { Upload } from '../../components/Upload'

const form = letterSchema
  .omit({ targetPaise: true })
  .extend({ kind: z.enum(['New', 'Pre-loved']), price: z.string() })
  .refine(
    (v) => v.kind === 'Pre-loved' || (/^\d+$/.test(v.price) && +v.price >= 1 && +v.price <= 100000),
    { path: ['price'], message: 'Use ₹1 to ₹1,00,000 in whole rupees.' },
  )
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
      kind: wish?.targetPaise === 0 ? 'Pre-loved' : 'New',
      price: wish?.targetPaise ? String(wish.targetPaise / 100) : '',
    },
  })
  const v = useWatch({ control })
  return (
    <section className="page shell">
      <h1 className="flourish">{wish ? 'Edit your letter' : 'Make a wish'}</h1>
      <div className="compose">
        <form
          className="sheet fields"
          noValidate
          onSubmit={handleSubmit(async (data) => {
            const { kind, price, ...fields } = data
            try {
              const id = await api.execute({
                kind: 'publish',
                letter: { ...fields, targetPaise: kind === 'New' ? Number(price) * 100 : 0 },
                id: wish?.id,
                version: wish?.version,
              })
              navigate('/wish/' + id, { replace: true })
            } catch (e) {
              fail((e as Error).message)
            }
          })}
        >
          <p className="script">Dear Santa,</p>
          <label>
            Product name
            <input {...register('title')} placeholder="A warm winter jacket" maxLength={60} />
          </label>
          <div className="pair">
            <label>
              Preference
              <select {...register('kind')}>
                <option>New</option>
                <option>Pre-loved</option>
              </select>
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
          {v.kind === 'New' && (
            <label>
              Price (₹)
              <input type="number" {...register('price')} placeholder="3500" />
            </label>
          )}
          <label>
            Product URL (optional)
            <input type="url" {...register('url')} placeholder="https://…" />
          </label>
          <Upload onBusy={setUploading} photo={v.photo ?? ''} change={(s) => setValue('photo', s)} />
          <label>
            Your story
            <textarea
              {...register('story')}
              maxLength={240}
              rows={3}
              placeholder="What would this gift mean to you?"
            />
          </label>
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
          <small>
            Public demo letter. Use fictional details and product photos only. No addresses, phone
            numbers or contact information.
          </small>
          {Object.entries(errors).map(([k, e]) => (
            <p role="alert" key={k}>
              {k} — {e.message}
            </p>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className="btn red" disabled={isSubmitting || uploading}>
            {wish ? 'Save changes' : 'Publish wish'}
          </button>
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
              raisedPaise: 0,
              targetPaise:
                v.kind === 'New'
                  ? Number(v.price) > 0 && Number(v.price) <= 100000 && Number.isInteger(Number(v.price))
                    ? Number(v.price) * 100
                    : -1
                  : 0,
            }}
          />
        </aside>
      </div>
    </section>
  )
}
