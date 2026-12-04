'use client'

import {
  Apple,
  Beef,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Coffee,
  CookingPot,
  Droplets,
  Egg,
  Fish,
  Goal,
  Leaf,
  Minus,
  MoreHorizontal,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Utensils,
  Wheat,
  X,
} from 'lucide-react'
import Image from 'next/image'
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import { openmojiSrc } from '@/lib/food-emojis'
import { dayTotals, weekTotals } from '@/stores/selectors'
import { useAppStore } from '@/stores/store'
import type { Goals, MealEntry, Nutrients, PlannerFood, SavedMeal } from '@/types'
import {
  addDays,
  addNutrients,
  dateKey,
  EMPTY_NUTRIENTS,
  estimateDailyGoals,
  fmt,
  normalizeText,
  scaleFood,
} from '@/utils'

export type { PlannerFood } from '@/types'

const HOURS = Array.from({ length: 24 }, (_, index) => index)
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const FULL_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const START_HOUR = 6
const BASE_HOUR_HEIGHT = 48

const categoryMeta: Record<
  PlannerFood['category'],
  { color: string; pale: string; icon: typeof Apple }
> = {
  fruit: { color: '#f06b55', pale: '#fff0ec', icon: Apple },
  vegetable: { color: '#65a972', pale: '#edf8ee', icon: Leaf },
  protein: { color: '#8f6d5b', pale: '#f7efeb', icon: Beef },
  grain: { color: '#d49b3f', pale: '#fff6df', icon: Wheat },
  dairy: { color: '#7d8fca', pale: '#eef1ff', icon: Droplets },
  drink: { color: '#5593ae', pale: '#e9f6fb', icon: Coffee },
  snack: { color: '#c47b9c', pale: '#faedf4', icon: Sparkles },
  meal: { color: '#b26c45', pale: '#fff0e7', icon: CookingPot },
  sauce: { color: '#b4843e', pale: '#fff5df', icon: Droplets },
}

const sourceNames: Record<PlannerFood['source'], string> = {
  foundation: 'Foundation Foods',
  'sr-legacy': 'SR Legacy',
  fndds: 'FNDDS',
  'open-food-facts': 'Open Food Facts',
}

const CATEGORY_FILTERS: ReadonlyArray<{
  value: 'all' | PlannerFood['category'] | 'saved-meal'
  label: string
}> = [
  { value: 'all', label: 'Tous' },
  { value: 'saved-meal', label: 'Repas' },
  { value: 'fruit', label: 'Fruits' },
  { value: 'vegetable', label: 'Légumes' },
  { value: 'protein', label: 'Protéines' },
  { value: 'grain', label: 'Céréales' },
  { value: 'dairy', label: 'Laitiers' },
  { value: 'drink', label: 'Boissons' },
  { value: 'meal', label: 'Plats préparés' },
  { value: 'sauce', label: 'Sauces' },
  { value: 'snack', label: 'Snacks' },
]

const CATEGORY_ORDER = CATEGORY_FILTERS.filter(
  (filter) => filter.value !== 'all' && filter.value !== 'saved-meal',
).map((filter) => filter.value)
const CATEGORY_LABELS = Object.fromEntries(
  CATEGORY_FILTERS.map(({ value, label }) => [value, label]),
) as Record<string, string>
const PAGE_SIZE = 120


function FoodEmoji({ emoji, size }: { emoji: string; size: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false)
  const px = size === 'lg' ? 40 : size === 'sm' ? 22 : 30
  if (failed) {
    return <span className={size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-2xl'}>{emoji}</span>
  }
  return (
    <Image
      src={openmojiSrc(emoji)}
      alt=""
      width={px}
      height={px}
      unoptimized
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}

function FoodMark({ food, size = 'md' }: { food: PlannerFood; size?: 'sm' | 'md' | 'lg' }) {
  const meta = categoryMeta[food.category]
  const Icon =
    food.name.toLowerCase().includes('œuf') || food.name.toLowerCase().includes('egg')
      ? Egg
      : food.name.toLowerCase().includes('saumon') || food.name.toLowerCase().includes('fish')
        ? Fish
        : meta.icon
  const dimensions = size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-8 w-8' : 'h-11 w-11'
  const iconSize = size === 'lg' ? 29 : size === 'sm' ? 15 : 20

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full ${dimensions}`}
      style={{ backgroundColor: meta.pale, color: meta.color }}
    >
      {food.emoji ? (
        <FoodEmoji emoji={food.emoji} size={size} />
      ) : (
        <Icon size={iconSize} strokeWidth={1.8} />
      )}
    </span>
  )
}

function Modal({
  children,
  onClose,
  width = 'max-w-lg',
}: {
  children: ReactNode
  onClose: () => void
  width?: string
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#1f2a24]/25 p-4 backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`max-h-[90vh] w-full ${width} overflow-auto rounded-[26px] bg-white shadow-2xl`}
      >
        {children}
      </div>
    </div>
  )
}

function NutrientRows({ nutrients }: { nutrients: Nutrients }) {
  const rows = [
    ['Protéines', nutrients.protein, 'g', '#4f8a63'],
    ['Glucides', nutrients.carbs, 'g', '#d4983f'],
    ['Lipides', nutrients.fat, 'g', '#b66d7b'],
    ['Fibres', nutrients.fiber, 'g', '#6a8d77'],
    ['Sucres', nutrients.sugar, 'g', '#a88055'],
    ['Sodium', nutrients.sodium, 'mg', '#78909c'],
  ] as const
  const max = Math.max(...rows.slice(0, 5).map((row) => row[1]), 1)

  return (
    <div className="space-y-3">
      {rows.map(([label, value, unit, color]) => (
        <div key={label} className="grid grid-cols-[78px_1fr_64px] items-center gap-3 text-sm">
          <span className="text-[#778078]">{label}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-[#edf0ec]">
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.min(100, (value / max) * 100)}%`, backgroundColor: color }}
            />
          </span>
          <span className="text-right font-semibold text-[#28332c]">
            {fmt(value, value < 10 ? 1 : 0)} {unit}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function MealPlanner({
  foods,
  weekStart,
}: {
  foods: PlannerFood[]
  weekStart: string
}) {
  const entries = useAppStore((state) => state.entries)
  const setEntries = useAppStore((state) => state.setEntries)
  const removeEntry = useAppStore((state) => state.removeEntry)
  const meals = useAppStore((state) => state.meals)
  const saveMeal = useAppStore((state) => state.saveMeal)
  const removeMeal = useAppStore((state) => state.removeMeal)
  const goals = useAppStore((state) => state.goals)
  const setGoals = useAppStore((state) => state.setGoals)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | PlannerFood['category'] | 'saved-meal'>('all')
  const [currentWeekStart, setCurrentWeekStart] = useState(() => new Date(weekStart))
  const [foodPanelOpen, setFoodPanelOpen] = useState(true)
  const [detailFood, setDetailFood] = useState<PlannerFood | null>(null)
  const [summary, setSummary] = useState<{ type: 'day' | 'week' | 'month'; day?: number } | null>(null)
  const [goalsOpen, setGoalsOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [calendarZoom, setCalendarZoom] = useState(1)
  const [mealComposerOpen, setMealComposerOpen] = useState(false)
  const [mealFoodIds, setMealFoodIds] = useState<string[]>([])
  const [mealName, setMealName] = useState('Nouveau repas')
  const [mealDay, setMealDay] = useState(() => (new Date().getDay() + 6) % 7)
  const [mealTime, setMealTime] = useState('12:00')
  const [portion, setPortion] = useState<{
    food: PlannerFood
    day: number
    minutes: number
    amount: number
    quantity: number
    entryId?: string
  } | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [dragOverDay, setDragOverDay] = useState<number | null>(null)
  const calendarScrollRef = useRef<HTMLDivElement>(null)
  const HOUR_HEIGHT = BASE_HOUR_HEIGHT * calendarZoom

  useEffect(() => {
    if (calendarScrollRef.current) {
      calendarScrollRef.current.scrollTop = START_HOUR * HOUR_HEIGHT
    }
  }, [HOUR_HEIGHT])

  const weekDates = useMemo(() => {
    const monday = currentWeekStart
    return DAYS.map((_, index) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + index)
      return date
    })
  }, [currentWeekStart])
  const currentWeekKey = dateKey(currentWeekStart)
  const visibleEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.week === currentWeekKey ||
          (!entry.week && currentWeekKey === dateKey(new Date(weekStart))),
      ),
    [currentWeekKey, entries, weekStart],
  )

  const foodById = useMemo(() => new Map(foods.map((food) => [food.id, food])), [foods])
  const searchIndex = useMemo(
    () =>
      [...foods]
        .sort(
          (a, b) =>
            CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
            a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }),
        )
        .map((food) => ({ food, text: normalizeText(`${food.name} ${food.brand ?? ''}`) })),
    [foods],
  )
  const mealSearchIndex = useMemo(
    () =>
      [...meals]
        .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
        .map((meal) => ({ meal, text: normalizeText(meal.name) })),
    [meals],
  )
  const queryTokens = useMemo(() => normalizeText(query).split(/\s+/).filter(Boolean), [query])
  // La recherche s'applique d'abord ; les filtres affinent ensuite ses résultats.
  const queryMatches = useMemo(
    () => searchIndex.filter(({ text }) => queryTokens.every((token) => text.includes(token))),
    [queryTokens, searchIndex],
  )
  const mealMatches = useMemo(
    () => mealSearchIndex.filter(({ text }) => queryTokens.every((token) => text.includes(token))),
    [mealSearchIndex, queryTokens],
  )
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: queryMatches.length + mealMatches.length,
      'saved-meal': mealMatches.length,
    }
    for (const { food } of queryMatches) counts[food.category] = (counts[food.category] ?? 0) + 1
    return counts
  }, [mealMatches.length, queryMatches])
  const filteredFoods = useMemo(
    () =>
      queryMatches
        .filter(
          ({ food }) =>
            category === 'all' || (category !== 'saved-meal' && food.category === category),
        )
        .map(({ food }) => food),
    [category, queryMatches],
  )
  const filteredMeals = useMemo(
    () => (category === 'all' || category === 'saved-meal' ? mealMatches.map(({ meal }) => meal) : []),
    [category, mealMatches],
  )

  useEffect(() => setVisibleCount(PAGE_SIZE), [query, category])

  const dailyTotals = useMemo(
    () => DAYS.map((_, day) => dayTotals(visibleEntries, foodById, day)),
    [foodById, visibleEntries],
  )
  const weekTotal = useMemo(() => weekTotals(dailyTotals), [dailyTotals])

  const monthlyWeekTotals = useMemo(() => {
    const totals = Array.from({ length: 5 }, () => EMPTY_NUTRIENTS)
    entries.forEach((entry) => {
      if (!entry.week) return
      const monday = new Date(`${entry.week}T12:00:00`)
      if (Number.isNaN(monday.getTime())) return
      const entryDate = addDays(monday, entry.day)
      if (entryDate.getFullYear() !== currentWeekStart.getFullYear() || entryDate.getMonth() !== currentWeekStart.getMonth()) return
      const food = foodById.get(entry.foodId)
      if (!food) return
      const weekIndex = Math.min(4, Math.floor((entryDate.getDate() - 1) / 7))
      totals[weekIndex] = addNutrients(totals[weekIndex], scaleFood(food, entry.amount, entry.quantity))
    })
    return totals
  }, [entries, foodById, currentWeekStart])
  const monthTotal = useMemo(
    () => monthlyWeekTotals.reduce((total, week) => addNutrients(total, week), EMPTY_NUTRIENTS),
    [monthlyWeekTotals],
  )

  function startFoodDrag(event: DragEvent, food: PlannerFood, entryId?: string) {
    event.dataTransfer.effectAllowed = entryId ? 'move' : 'copy'
    event.dataTransfer.setData('application/x-food-id', food.id)
    if (entryId) event.dataTransfer.setData('application/x-entry-id', entryId)
  }

  function startMealDrag(event: DragEvent, meal: SavedMeal) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/x-meal-id', meal.id)
  }

  function addMealToCalendar(meal: SavedMeal, day: number, minutes: number) {
    const newEntries: MealEntry[] = meal.items.flatMap((item) =>
      foodById.has(item.foodId)
        ? [
            {
              id: crypto.randomUUID(),
              foodId: item.foodId,
              week: currentWeekKey,
              day,
              minutes,
              amount: item.amount,
              quantity: item.quantity,
              mealId: meal.id,
            },
          ]
        : [],
    )
    setEntries((current) => [...current, ...newEntries])
  }

  function dropFood(event: DragEvent<HTMLDivElement>, day: number) {
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const rawMinutes = ((event.clientY - rect.top) / HOUR_HEIGHT) * 60
    const minutes = Math.max(0, Math.min(1430, Math.round(rawMinutes / 15) * 15))
    const meal = meals.find(
      (candidate) => candidate.id === event.dataTransfer.getData('application/x-meal-id'),
    )
    if (meal) {
      addMealToCalendar(meal, day, minutes)
      return
    }
    const food = foodById.get(event.dataTransfer.getData('application/x-food-id'))
    if (!food) return
    const entryId = event.dataTransfer.getData('application/x-entry-id') || undefined
    const existing = entryId ? visibleEntries.find((entry) => entry.id === entryId) : undefined
    setPortion({
      food,
      day,
      minutes,
      amount: existing?.amount ?? food.servingSize,
      quantity: existing?.quantity ?? 1,
      entryId,
    })
  }

  function quickAddFood(food: PlannerFood) {
    const today = weekDates.findIndex((date) => date.toDateString() === new Date().toDateString())
    setPortion({
      food,
      day: today >= 0 ? today : 0,
      minutes: 12 * 60,
      amount: food.servingSize,
      quantity: 1,
    })
  }

  function onFoodKeyDown(event: KeyboardEvent, food: PlannerFood) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setDetailFood(food)
    }
  }

  function savePortion() {
    if (!portion) return
    if (portion.entryId) {
      setEntries((current) =>
        current.map((entry) =>
          entry.id === portion.entryId
            ? {
                ...entry,
                week: currentWeekKey,
                day: portion.day,
                minutes: portion.minutes,
                amount: portion.amount,
                quantity: portion.quantity,
              }
            : entry,
        ),
      )
    } else {
      setEntries((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          foodId: portion.food.id,
          week: currentWeekKey,
          day: portion.day,
          minutes: portion.minutes,
          amount: portion.amount,
          quantity: portion.quantity,
        },
      ])
    }
    setPortion(null)
  }

  function createMeal() {
    if (!mealFoodIds.length) return
    const [hours, minutes] = mealTime.split(':').map(Number)
    const meal: SavedMeal = {
      id: crypto.randomUUID(),
      name: mealName.trim() || 'Repas',
      emoji: '🍲',
      createdAt: new Date().toISOString(),
      items: mealFoodIds.flatMap((foodId) => {
        const food = foodById.get(foodId)
        return food ? [{ foodId, amount: food.servingSize, quantity: 1 }] : []
      }),
    }
    saveMeal(meal)
    addMealToCalendar(meal, mealDay, hours * 60 + minutes)
    setMealComposerOpen(false)
    setMealFoodIds([])
    setMealName('Nouveau repas')
  }

  function goToToday() {
    const today = new Date()
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
    monday.setHours(12, 0, 0, 0)
    setCurrentWeekStart(monday)
  }

  function shiftMonth(months: number) {
    setCurrentWeekStart((current) => {
      const next = new Date(current)
      next.setMonth(next.getMonth() + months)
      next.setDate(next.getDate() - ((next.getDay() + 6) % 7))
      next.setHours(12, 0, 0, 0)
      return next
    })
  }

  const formatTime = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  const estimatedGoals = estimateDailyGoals(goals)

  return (
    <main className="h-dvh overflow-hidden bg-[#f5f6f1] text-[#263129]">
      <header className="flex h-[74px] items-center justify-between border-b border-[#dfe3dc] bg-[#fbfcf8] px-7">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#315c46] text-white shadow-sm">
            <Utensils size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[19px] font-semibold tracking-[-0.03em]">Table d’Alexis</h1>
              <span className="rounded-full bg-[#e7f2e9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#4e7b5e]">
                beta
              </span>
            </div>
            <p className="text-xs text-[#899189]">Mieux manger, un repas à la fois</p>
          </div>
        </div>

        <div className="hidden items-center gap-1 text-sm font-semibold text-[#59645c] md:flex">
          <button onClick={goToToday} className="rounded-lg border border-[#dfe3dc] bg-white px-2.5 py-2 text-xs font-semibold hover:bg-[#f0f5ef]">Aujourd’hui</button>
          <button onClick={() => setSummary({ type: 'month' })} className="rounded-lg border border-[#dfe3dc] bg-white px-2.5 py-2 text-xs font-semibold hover:bg-[#f0f5ef]">Bilan du mois</button>
          <button onClick={() => shiftMonth(-1)} aria-label="Mois précédent" title="Mois précédent" className="grid h-9 w-9 place-items-center rounded-xl border border-[#dfe3dc] bg-white transition hover:bg-[#e9ede7] hover:text-[#315c46]"><ChevronLeft size={15} /><span className="sr-only">Mois précédent</span></button>
          <button
            onClick={() => setCurrentWeekStart((current) => addDays(current, -7))}
            aria-label="Semaine précédente"
            className="grid h-9 w-9 place-items-center rounded-xl transition hover:bg-[#e9ede7] hover:text-[#315c46]"
          >
            <ChevronLeft size={18} />
          </button>
          <span>
            {weekDates[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} —{' '}
            {weekDates[6].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </span>
          <button
            onClick={() => setCurrentWeekStart((current) => addDays(current, 7))}
            aria-label="Semaine suivante"
            className="grid h-9 w-9 place-items-center rounded-xl transition hover:bg-[#e9ede7] hover:text-[#315c46]"
          >
            <ChevronRight size={18} />
          </button>
          <button onClick={() => shiftMonth(1)} aria-label="Mois suivant" title="Mois suivant" className="grid h-9 w-9 place-items-center rounded-xl transition hover:bg-[#e9ede7] hover:text-[#315c46]"><ChevronRight size={15} /></button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setGoalsOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-[#315c46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#274c39]"
          >
            <Goal size={17} />
            <span className="hidden sm:inline">Objectifs</span>
          </button>
          <button
            onClick={() => setHelpOpen(true)}
            aria-label="Aide"
            title="Ouvrir l’aide"
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#dfe3dc] bg-white text-[#687269] transition hover:bg-[#f0f5ef] hover:text-[#315c46]"
          >
            <CircleHelp size={18} />
          </button>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-[#e4b687] text-sm font-bold text-[#69472f]">
            A
          </div>
        </div>
      </header>

      <div
        className={`grid h-[calc(100dvh-74px)] min-h-0 grid-cols-1 transition-[grid-template-columns] ${
          foodPanelOpen ? 'lg:grid-cols-[292px_minmax(0,1fr)]' : 'lg:grid-cols-[62px_minmax(0,1fr)]'
        }`}
      >
        <aside className="relative hidden min-h-0 flex-col border-r border-[#dfe3dc] bg-[#fbfcf8] lg:flex">
          {!foodPanelOpen && (
            <div className="flex h-full flex-col items-center py-4">
              <button
                onClick={() => setFoodPanelOpen(true)}
                aria-label="Déployer la sélection des aliments"
                title="Déployer les aliments"
                className="grid h-10 w-10 place-items-center rounded-xl border border-[#dfe3dc] bg-white text-[#59645c] transition hover:border-[#9eb0a2] hover:text-[#315c46]"
              >
                <PanelLeftOpen size={18} />
              </button>
              <span className="mt-5 [writing-mode:vertical-rl] text-[10px] font-bold uppercase tracking-[0.18em] text-[#8a928b]">
                Aliments
              </span>
            </div>
          )}
          {foodPanelOpen && (
            <>
              <div className="border-b border-[#e5e8e1] p-5 pb-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold tracking-[-0.02em]">Aliments & repas</h2>
                    <p className="mt-0.5 text-xs text-[#8a928b]">
                      {foods.length} aliments · {meals.length} repas
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setMealComposerOpen(true)}
                      aria-label="Créer un repas"
                      title="Créer un repas"
                      className="grid h-8 w-8 place-items-center rounded-lg bg-[#315c46] text-white"
                    >
                      <CookingPot size={15} />
                    </button>
                    <button
                      onClick={() => setFoodPanelOpen(false)}
                      aria-label="Rétracter la sélection des aliments"
                      title="Rétracter les aliments"
                      className="grid h-8 w-8 place-items-center rounded-lg border border-[#dfe3dc] bg-white text-[#69736b]"
                    >
                      <PanelLeftClose size={15} />
                    </button>
                  </div>
                </div>
                <label className="flex items-center gap-2 rounded-xl border border-[#d9ded7] bg-white px-3 py-2.5 focus-within:border-[#6d9279] focus-within:ring-2 focus-within:ring-[#dce9df]">
                  <Search size={16} className="text-[#8b948d]" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Rechercher aliment ou repas"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#a2a8a2]"
                  />
                  {query && (
                    <button onClick={() => setQuery('')} aria-label="Effacer">
                      <X size={14} />
                    </button>
                  )}
                </label>
                <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                  {CATEGORY_FILTERS.map(({ value, label }) => {
                    const count = categoryCounts[value] ?? 0
                    return (
                      <button
                        key={value}
                        onClick={() => setCategory(value)}
                        disabled={count === 0 && category !== value}
                        className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          category === value
                            ? 'bg-[#315c46] text-white'
                            : 'border border-[#dfe3dc] bg-white text-[#6e786f]'
                        }`}
                      >
                        {label} <span className="opacity-60">{count}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <p className="px-2 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#9aa19b]">
                  Glisser vers le calendrier
                </p>
                <div className="space-y-1.5">
                  {filteredMeals.length > 0 && (
                    <p className="sticky top-0 z-10 -mx-1 bg-[#f7f8f4]/95 px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#719078] backdrop-blur">
                      Repas enregistrés · {filteredMeals.length}
                    </p>
                  )}
                  {filteredMeals.map((meal) => (
                    <div
                      key={meal.id}
                      role="button"
                      tabIndex={0}
                      draggable
                      onDragStart={(event) => startMealDrag(event, meal)}
                      onDragEnd={() => setDragOverDay(null)}
                      className="group flex w-full cursor-grab select-none items-center gap-3 rounded-2xl border border-[#ecd8c9] bg-[#fffaf6] p-2.5 text-left transition hover:bg-white hover:shadow-sm active:cursor-grabbing"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fff0e7]">
                        <FoodEmoji emoji={meal.emoji} size="md" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{meal.name}</span>
                        <span className="mt-0.5 block text-[11px] text-[#8b948c]">
                          {meal.items.length} aliment{meal.items.length > 1 ? 's' : ''}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          const today = weekDates.findIndex(
                            (date) => date.toDateString() === new Date().toDateString(),
                          )
                          addMealToCalendar(meal, today >= 0 ? today : 0, 12 * 60)
                        }}
                        aria-label={`Ajouter le repas ${meal.name}`}
                        title="Ajouter au planning"
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#315c46] hover:bg-[#eef3ec]"
                      >
                        <Plus size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          removeMeal(meal.id)
                        }}
                        aria-label={`Supprimer le repas ${meal.name}`}
                        title="Supprimer ce repas enregistré"
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#a6554a] opacity-60 hover:bg-[#fff0ed] group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {filteredFoods.slice(0, visibleCount).map((food, index, list) => (
                    <Fragment key={food.id}>
                      {category === 'all' && (index === 0 || list[index - 1].category !== food.category) && (
                        <p className="sticky top-0 z-10 -mx-1 bg-[#f7f8f4]/95 px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#719078] backdrop-blur">
                          {CATEGORY_LABELS[food.category]} · {categoryCounts[food.category] ?? 0}
                        </p>
                      )}
                      <div
                        role="button"
                        tabIndex={0}
                        draggable
                        onDragStart={(event) => startFoodDrag(event, food)}
                        onDragEnd={() => setDragOverDay(null)}
                        onClick={() => setDetailFood(food)}
                        onKeyDown={(event) => onFoodKeyDown(event, food)}
                        className="group flex w-full cursor-grab select-none items-center gap-3 rounded-2xl border border-transparent p-2.5 text-left transition hover:border-[#e2e6df] hover:bg-white hover:shadow-sm focus-visible:border-[#6d9279] focus-visible:outline-none active:cursor-grabbing"
                      >
                        <FoodMark food={food} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{food.name}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-[#8b948c]">
                            {food.brand ? `${food.brand} · ` : ''}
                            {fmt(food.calories)} kcal · 100 {food.servingUnit}
                          </span>
                        </span>
                        <button
                          type="button"
                          draggable={false}
                          onClick={(event) => {
                            event.stopPropagation()
                            quickAddFood(food)
                          }}
                          aria-label={`Ajouter ${food.name} au planning`}
                          title="Ajouter au planning"
                          className="grid h-7 w-7 place-items-center rounded-lg text-[#a1a8a1] opacity-60 transition hover:bg-[#eef3ec] hover:text-[#315c46] group-hover:opacity-100"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </Fragment>
                  ))}
                  {filteredFoods.length > visibleCount && (
                    <button
                      onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                      className="w-full rounded-xl border border-[#dfe3dc] bg-white py-2.5 text-xs font-semibold text-[#315c46] hover:bg-[#f0f6f1]"
                    >
                      Afficher plus ({filteredFoods.length - visibleCount} restants)
                    </button>
                  )}
                  {!filteredFoods.length && !filteredMeals.length && (
                    <div className="m-2 rounded-2xl border border-dashed border-[#d7ddd5] p-6 text-center">
                      <Leaf className="mx-auto mb-3 text-[#8daa96]" size={24} />
                      <p className="text-sm font-semibold">Aucun aliment trouvé</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#8a938b]">
                        {foods.length || meals.length
                          ? 'Essayez un autre mot ou un autre filtre.'
                          : 'Le catalogue peut être complété depuis l’administration.'}
                      </p>
                      {category !== 'all' && (categoryCounts.all ?? 0) > 0 && (
                        <button
                          onClick={() => setCategory('all')}
                          className="mt-3 rounded-full bg-[#315c46] px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Voir les {categoryCounts.all} résultats dans toutes les catégories
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="border-t border-[#e5e8e1] p-4 text-[10px] leading-relaxed text-[#969d97]">
                Valeurs issues des jeux USDA et d’Open Food Facts. Emojis :{' '}
                <a href="https://openmoji.org" target="_blank" rel="noreferrer" className="underline">
                  OpenMoji
                </a>{' '}
                (CC BY-SA 4.0).
              </div>
            </>
          )}
        </aside>

        <section className="min-h-0 min-w-0 overflow-x-auto bg-[#f5f6f1]">
          <div className="grid h-full min-w-[820px] grid-rows-[68px_minmax(0,1fr)_78px]">
            <div className="grid grid-cols-[62px_repeat(7,minmax(110px,1fr))] border-b border-[#dfe3dc] bg-[#fbfcf8] pr-2">
              <div className="grid place-items-center border-r border-[#e5e8e1] text-[#a0a7a0]">
                <MoreHorizontal size={18} />
              </div>
              {DAYS.map((name, day) => {
                const isToday = new Date().toDateString() === weekDates[day].toDateString()
                return (
                  <div
                    key={name}
                    className={`flex items-center justify-center gap-2 border-r border-[#e5e8e1] last:border-r-0 ${
                      isToday ? 'bg-[#f1f7f2]' : ''
                    }`}
                  >
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.12em] ${
                        isToday ? 'text-[#315c46]' : 'text-[#7d867f]'
                      }`}
                    >
                      {name}
                    </span>
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full text-sm font-semibold ${
                        isToday ? 'bg-[#315c46] text-white' : 'text-[#3f4942]'
                      }`}
                    >
                      {weekDates[day].getDate()}
                    </span>
                  </div>
                )
              })}
            </div>

            <div
              ref={calendarScrollRef}
              className="calendar-scroll min-h-0 overflow-y-auto"
              onWheel={(event) => {
                if (event.ctrlKey || event.metaKey) {
                  event.preventDefault()
                  setCalendarZoom((zoom) => Math.max(0.65, Math.min(1.8, zoom + (event.deltaY < 0 ? 0.1 : -0.1))))
                }
              }}
              onDoubleClick={(event) => {
                const target = event.target as HTMLElement
                if (target.closest('.calendar-day') && !target.closest('[role="button"]')) {
                  event.stopPropagation()
                  setCalendarZoom((zoom) => zoom > 1 ? 1 : 1.35)
                }
              }}
              title="Ctrl + molette pour zoomer · Double-clic sur une case pour zoomer"
            >
              <div
                className="grid grid-cols-[62px_repeat(7,minmax(110px,1fr))]"
                style={{ height: HOURS.length * HOUR_HEIGHT }}
              >
                <div className="relative border-r border-[#dfe3dc] bg-[#f7f8f4]">
                  {HOURS.map((hour) => (
                    <span
                      key={hour}
                      className="absolute right-3 -translate-y-1/2 text-[10px] font-medium text-[#929a93]"
                      style={{ top: hour * HOUR_HEIGHT + 13 }}
                    >
                      {String(hour).padStart(2, '0')}:00
                    </span>
                  ))}
                </div>
                {DAYS.map((_, day) => (
                  <div
                    key={day}
                    className={`calendar-day relative border-r border-[#e1e5df] transition-colors last:border-r-0 ${
                      dragOverDay === day ? 'bg-[#e8f3ec] ring-2 ring-inset ring-[#9fc1aa]' : 'bg-white/60'
                    }`}
                    onDragOver={(event) => {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = event.dataTransfer.types.includes(
                        'application/x-entry-id',
                      )
                        ? 'move'
                        : 'copy'
                      setDragOverDay(day)
                    }}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setDragOverDay(null)
                      }
                    }}
                    onDrop={(event) => {
                      setDragOverDay(null)
                      dropFood(event, day)
                    }}
                  >
                    {HOURS.map((hour) => (
                      <span
                        key={hour}
                        className="pointer-events-none absolute inset-x-0 border-t border-[#e9ece7]"
                        style={{ top: hour * HOUR_HEIGHT }}
                      />
                    ))}
                    {visibleEntries
                      .filter((entry) => entry.day === day)
                      .map((entry) => {
                        const food = foodById.get(entry.foodId)
                        if (!food) return null
                        const meta = categoryMeta[food.category]
                        const sameSlotIndex = visibleEntries
                          .filter((candidate) => candidate.day === day && candidate.minutes === entry.minutes)
                          .findIndex((candidate) => candidate.id === entry.id)
                        return (
                          <div
                            key={entry.id}
                            role="button"
                            tabIndex={0}
                            draggable
                            onDragStart={(event) => startFoodDrag(event, food, entry.id)}
                            onDragEnd={() => setDragOverDay(null)}
                            onClick={() => setDetailFood(food)}
                            onKeyDown={(event) => onFoodKeyDown(event, food)}
                            title={`${meals.find((meal) => meal.id === entry.mealId)?.name ? `${meals.find((meal) => meal.id === entry.mealId)?.name} · ` : ''}${food.name} — ${entry.amount * entry.quantity} ${food.servingUnit}`}
                            className="group absolute left-1 z-10 flex h-[38px] w-11 cursor-grab select-none items-center justify-center rounded-lg border p-1 text-left shadow-sm transition hover:z-20 hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing"
                            style={{
                              top: (entry.minutes / 60) * HOUR_HEIGHT + 3 + sameSlotIndex * 40,
                              borderColor: `${meta.color}42`,
                              backgroundColor: meta.pale,
                            }}
                          >
                            <FoodMark food={food} size="sm" />
                            <span className="sr-only">{food.name} · {formatTime(entry.minutes)} · {fmt(entry.amount * entry.quantity)} {food.servingUnit}</span>
                            <button
                              type="button"
                              draggable={false}
                              onClick={(event) => {
                                event.stopPropagation()
                                removeEntry(entry.id)
                              }}
                              aria-label={`Supprimer ${food.name} du calendrier`}
                              title="Supprimer"
                              className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-[#a6554a] text-white opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                            >
                              <X size={10} strokeWidth={2.5} />
                            </button>
                          </div>
                        )
                      })}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-[62px_repeat(7,minmax(110px,1fr))] border-t border-[#dce1da] bg-[#fbfcf8] pr-2">
              <button
                onClick={() => setSummary({ type: 'week' })}
                className="flex flex-col items-center justify-center border-r border-[#e5e8e1] text-[#315c46] transition hover:bg-[#f0f6f1]"
                title="Résumé de la semaine"
              >
                <span className="text-[9px] font-bold uppercase tracking-wider">Semaine</span>
                <span className="mt-1 text-xs font-bold">{fmt(weekTotal.calories / 1000, 1)}k</span>
              </button>
              {dailyTotals.map((total, day) => (
                <button
                  key={day}
                  onClick={() => setSummary({ type: 'day', day })}
                  className="group flex items-center justify-center border-r border-[#e5e8e1] px-2 last:border-r-0 hover:bg-[#f2f6f1]"
                >
                  <div className="w-full text-left">
                    <div className="mb-1.5 flex items-end justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8d958e]">
                        Total
                      </span>
                      <span className="text-xs font-bold text-[#354139]">
                        {fmt(total.calories)}{' '}
                        <span className="font-normal text-[#939a94]">kcal</span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#e6eae4]">
                      <div
                        className="h-full rounded-full bg-[#6d9a78] transition-all"
                        style={{
                          width: `${Math.min(100, (total.calories / goals.calories) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[9px] text-[#8d958e]">
                      <span>P {fmt(total.protein)}g</span>
                      <span>G {fmt(total.carbs)}g</span>
                      <span>L {fmt(total.fat)}g</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {mealComposerOpen && (
        <Modal onClose={() => setMealComposerOpen(false)} width="max-w-2xl">
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#719078]">Composer</p><h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">Créer un repas</h2><p className="mt-1 text-sm text-[#858e86]">Nomme et compose ton repas. Il sera ajouté au planning et enregistré dans la bibliothèque pour être réutilisé.</p></div>
              <button onClick={() => setMealComposerOpen(false)} aria-label="Fermer" className="rounded-full bg-[#f1f3ef] p-2"><X size={17} /></button>
            </div>
            <label className="mt-5 block"><span className="mb-1 block text-xs font-medium text-[#7d867e]">Nom du repas</span><input value={mealName} onChange={(event) => setMealName(event.target.value)} className="w-full rounded-xl border border-[#dfe3dc] px-3 py-2.5 text-sm outline-none focus:border-[#6d9279]" /></label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label><span className="mb-1 block text-xs font-medium text-[#7d867e]">Jour</span><select value={mealDay} onChange={(event) => setMealDay(Number(event.target.value))} className="w-full rounded-xl border border-[#dfe3dc] bg-white px-3 py-2.5 text-sm">{FULL_DAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
              <label><span className="mb-1 block text-xs font-medium text-[#7d867e]">Heure</span><input type="time" value={mealTime} onChange={(event) => setMealTime(event.target.value)} className="w-full rounded-xl border border-[#dfe3dc] px-3 py-2.5 text-sm" /></label>
            </div>
            <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-[#e1e5df] p-2">
              {foods.slice(0, 500).map((food) => (
                <label key={food.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-[#f5f7f3]">
                  <input type="checkbox" checked={mealFoodIds.includes(food.id)} onChange={(event) => setMealFoodIds((current) => event.target.checked ? [...current, food.id] : current.filter((id) => id !== food.id))} />
                  <FoodMark food={food} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{food.name}</span>
                  <span className="text-xs text-[#8b948c]">{fmt(food.calories)} kcal/100</span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#858e86]">{mealFoodIds.length} aliment(s) sélectionné(s)</span>
              <button onClick={createMeal} disabled={!mealFoodIds.length || !mealName.trim()} className="rounded-xl bg-[#315c46] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Enregistrer et ajouter</button>
            </div>
          </div>
        </Modal>
      )}

      {helpOpen && (
        <Modal onClose={() => setHelpOpen(false)}>
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#719078]">Guide rapide</p><h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">Comment utiliser le planning</h2></div>
              <button onClick={() => setHelpOpen(false)} aria-label="Fermer l’aide" className="rounded-full bg-[#f1f3ef] p-2"><X size={17} /></button>
            </div>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#657068]">
              <p><strong className="text-[#315c46]">Ajouter un aliment :</strong> fais glisser un aliment depuis la colonne de gauche vers le jour et l’heure souhaités, ou utilise le bouton +.</p>
              <p><strong className="text-[#315c46]">Créer un repas :</strong> utilise le bouton marmite dans la bibliothèque. Le repas reste enregistré avec les aliments, apparaît dans la recherche et peut être glissé plusieurs fois.</p>
              <p><strong className="text-[#315c46]">Modifier ou supprimer :</strong> clique sur un aliment pour voir sa fiche, déplace-le par glisser-déposer ou utilise la croix qui apparaît directement sur son icône pour le supprimer.</p>
              <p><strong className="text-[#315c46]">Naviguer :</strong> utilise les flèches pour changer de semaine ou de mois. « Aujourd’hui » recentre le planning sur la semaine actuelle.</p>
              <p><strong className="text-[#315c46]">Zoomer :</strong> maintiens Ctrl (ou ⌘ sur Mac) et utilise la molette, ou double-clique dans une case du calendrier. Refais un double-clic pour revenir au zoom normal.</p>
              <p><strong className="text-[#315c46]">Faire le bilan :</strong> clique sur les totaux en bas du calendrier pour consulter le résumé nutritionnel du jour ou de la semaine.</p>
            </div>
            <button onClick={() => setHelpOpen(false)} className="mt-6 w-full rounded-xl bg-[#315c46] py-3 text-sm font-semibold text-white">J’ai compris</button>
          </div>
        </Modal>
      )}

      {detailFood && (
        <Modal onClose={() => setDetailFood(null)}>
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <FoodMark food={detailFood} size="lg" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7e987f]">
                    {sourceNames[detailFood.source]} ·{' '}
                    {detailFood.source === 'open-food-facts' ? 'Code-barres' : 'FDC'}{' '}
                    {detailFood.fdcId}
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">
                    {detailFood.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#879087]">
                    Valeurs pour 100 {detailFood.servingUnit}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailFood(null)}
                className="grid h-9 w-9 place-items-center rounded-full bg-[#f2f4f0] text-[#727b73]"
              >
                <X size={17} />
              </button>
            </div>
            <div className="my-6 rounded-2xl bg-[#315c46] p-5 text-white">
              <p className="text-xs text-white/65">Énergie</p>
              <p className="mt-1 text-4xl font-semibold tracking-[-0.05em]">
                {fmt(detailFood.calories)}
                <span className="ml-2 text-base font-normal text-white/65">kcal</span>
              </p>
            </div>
            <NutrientRows nutrients={detailFood} />
          </div>
        </Modal>
      )}

      {portion && (
        <Modal onClose={() => setPortion(null)} width="max-w-md">
          <div className="p-6">
            <div className="flex items-center gap-3">
              <FoodMark food={portion.food} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{portion.food.name}</p>
                <p className="text-xs text-[#8a938b]">
                  {FULL_DAYS[portion.day]} à {formatTime(portion.minutes)}
                </p>
              </div>
              <button onClick={() => setPortion(null)} className="rounded-full bg-[#f2f4f0] p-2">
                <X size={16} />
              </button>
            </div>
            <div className="my-6 grid grid-cols-2 gap-3">
              <label className="rounded-2xl border border-[#dfe3dc] p-3">
                <span className="text-xs font-medium text-[#7e877f]">Quantité</span>
                <span className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() =>
                      setPortion((current) =>
                        current
                          ? { ...current, quantity: Math.max(1, current.quantity - 1) }
                          : current,
                      )
                    }
                    className="grid h-7 w-7 place-items-center rounded-lg bg-[#f0f3ee]"
                  >
                    <Minus size={13} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={portion.quantity}
                    onChange={(event) =>
                      setPortion({ ...portion, quantity: Math.max(1, Number(event.target.value)) })
                    }
                    className="w-full min-w-0 bg-transparent text-center text-lg font-semibold outline-none"
                  />
                  <button
                    onClick={() => setPortion({ ...portion, quantity: portion.quantity + 1 })}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-[#f0f3ee]"
                  >
                    <Plus size={13} />
                  </button>
                </span>
              </label>
              <label className="rounded-2xl border border-[#dfe3dc] p-3">
                <span className="text-xs font-medium text-[#7e877f]">
                  {portion.food.servingUnit === 'ml' ? 'Volume' : 'Poids'}
                </span>
                <span className="mt-2 flex items-baseline">
                  <input
                    type="number"
                    min={1}
                    value={portion.amount}
                    onChange={(event) =>
                      setPortion({ ...portion, amount: Math.max(1, Number(event.target.value)) })
                    }
                    className="w-full min-w-0 bg-transparent text-lg font-semibold outline-none"
                  />
                  <span className="text-sm text-[#8b948c]">{portion.food.servingUnit}</span>
                </span>
              </label>
            </div>
            <div className="mb-5 flex items-center justify-between rounded-2xl bg-[#f3f6f1] px-4 py-3">
              <span className="text-sm text-[#727c74]">Apport estimé</span>
              <span className="font-semibold">
                {fmt(scaleFood(portion.food, portion.amount, portion.quantity).calories)} kcal
              </span>
            </div>
            <div className="flex gap-2">
              {portion.entryId && (
                <button
                  onClick={() => {
                    setEntries((current) => current.filter((entry) => entry.id !== portion.entryId))
                    setPortion(null)
                  }}
                  className="rounded-xl border border-[#e0b8b2] px-4 py-3 text-sm font-semibold text-[#a6554a] hover:bg-[#fff4f2]"
                >
                  Retirer
                </button>
              )}
              <button
                onClick={savePortion}
                className="flex-1 rounded-xl bg-[#315c46] py-3 text-sm font-semibold text-white hover:bg-[#294e3b]"
              >
                {portion.entryId ? 'Mettre à jour le repas' : 'Ajouter au planning'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {goalsOpen && (
        <Modal onClose={() => setGoalsOpen(false)} width="max-w-2xl">
          <div className="p-7">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#719078]">
                  Profil nutritionnel
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">
                  Objectifs d’Alexis
                </h2>
                <p className="mt-1 text-sm text-[#858e86]">
                  Ajuste les repères selon ton rythme et tes besoins.
                </p>
              </div>
              <button onClick={() => setGoalsOpen(false)} className="rounded-full bg-[#f1f3ef] p-2">
                <X size={17} />
              </button>
            </div>
            <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Poids', 'weight', 'kg'],
                ['Taille', 'height', 'cm'],
                ['Âge', 'age', 'ans'],
                ['Sport', 'sportHours', 'h/sem.'],
              ].map(([label, key, unit]) => (
                <label key={key} className="rounded-2xl border border-[#dfe3dc] p-4">
                  <span className="text-xs text-[#7d867e]">{label}</span>
                  <span className="mt-1 flex items-baseline gap-1">
                    <input
                      type="number"
                      value={goals[key as keyof Goals]}
                      onChange={(event) =>
                        setGoals({ ...goals, [key]: Math.max(1, Number(event.target.value)) })
                      }
                      className="w-full min-w-0 bg-transparent text-xl font-semibold outline-none"
                    />
                    <span className="text-xs text-[#8d958e]">{unit}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <label className="rounded-2xl border border-[#dfe3dc] p-4">
                <span className="mb-2 block text-xs text-[#7d867e]">Genre</span>
                <select
                  value={goals.gender}
                  onChange={(event) =>
                    setGoals({ ...goals, gender: event.target.value as Goals['gender'] })
                  }
                  className="w-full bg-transparent text-sm font-semibold outline-none"
                >
                  <option value="woman">Femme</option>
                  <option value="man">Homme</option>
                  <option value="non-binary">Non-binaire / autre</option>
                </select>
              </label>
              <label className="rounded-2xl border border-[#dfe3dc] p-4">
                <span className="mb-2 block text-xs text-[#7d867e]">Objectif</span>
                <select
                  value={goals.objective}
                  onChange={(event) =>
                    setGoals({ ...goals, objective: event.target.value as Goals['objective'] })
                  }
                  className="w-full bg-transparent text-sm font-semibold outline-none"
                >
                  <option value="lose">Perdre du poids</option>
                  <option value="maintain">Maintenir mon poids</option>
                  <option value="gain">Prendre du poids / muscle</option>
                </select>
              </label>
            </div>
            <div className="mb-6 rounded-2xl bg-[#edf5ee] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#315c46]">
                    <Sparkles size={16} />
                    IMC estimé : {fmt(goals.weight / (goals.height / 100) ** 2, 1)}
                  </div>
                  <p className="mt-1 text-xs text-[#6c7d6f]">
                    Besoin estimé selon ton profil : {fmt(estimatedGoals.calories)} kcal / jour
                  </p>
                </div>
                <button
                  onClick={() => setGoals({ ...goals, ...estimatedGoals })}
                  className="rounded-xl border border-[#b9d0be] bg-white px-3 py-2 text-xs font-semibold text-[#315c46] transition hover:border-[#73917a]"
                >
                  Utiliser cette estimation
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#6c7d6f]">
                Ce repère est indicatif. Pour un objectif médical ou une perte de poids importante,
                demande conseil à un professionnel de santé.
              </p>
            </div>
            <h3 className="mb-3 text-sm font-semibold">Repères quotidiens</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Calories', 'calories', 'kcal'],
                ['Protéines', 'protein', 'g'],
                ['Glucides', 'carbs', 'g'],
                ['Lipides', 'fat', 'g'],
              ].map(([label, key, unit]) => (
                <label key={key} className="rounded-xl border border-[#dfe3dc] p-3">
                  <span className="block text-[10px] text-[#7d867e]">{label}</span>
                  <span className="mt-1 flex items-baseline gap-1">
                    <input
                      type="number"
                      value={goals[key as keyof Goals]}
                      onChange={(event) =>
                        setGoals({ ...goals, [key]: Math.max(1, Number(event.target.value)) })
                      }
                      className="w-full min-w-0 bg-transparent font-semibold outline-none"
                    />
                    <span className="text-[9px] text-[#9aa19b]">{unit}</span>
                  </span>
                </label>
              ))}
            </div>
            <button
              onClick={() => setGoalsOpen(false)}
              className="mt-6 w-full rounded-xl bg-[#315c46] py-3 text-sm font-semibold text-white"
            >
              Enregistrer mes objectifs
            </button>
          </div>
        </Modal>
      )}

      {summary && (
        <SummaryModal
          summary={summary}
          dailyTotals={dailyTotals}
          weekTotal={weekTotal}
          monthTotal={monthTotal}
          monthlyWeekTotals={monthlyWeekTotals}
          monthDays={new Date(currentWeekStart.getFullYear(), currentWeekStart.getMonth() + 1, 0).getDate()}
          monthLabel={currentWeekStart.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          goals={goals}
          entries={visibleEntries}
          foods={foods}
          onClose={() => setSummary(null)}
        />
      )}
    </main>
  )
}

function SummaryModal({
  summary,
  dailyTotals,
  weekTotal,
  monthTotal,
  monthlyWeekTotals,
  monthDays,
  monthLabel,
  goals,
  entries,
  foods,
  onClose,
}: {
  summary: { type: 'day' | 'week' | 'month'; day?: number }
  dailyTotals: Nutrients[]
  weekTotal: Nutrients
  monthTotal: Nutrients
  monthlyWeekTotals: Nutrients[]
  monthDays: number
  monthLabel: string
  goals: Goals
  entries: MealEntry[]
  foods: PlannerFood[]
  onClose: () => void
}) {
  const isWeek = summary.type === 'week'
  const isMonth = summary.type === 'month'
  const total = isWeek ? weekTotal : isMonth ? monthTotal : dailyTotals[summary.day ?? 0]
  const multiplier = isWeek ? 7 : isMonth ? monthDays : 1
  const target = {
    calories: goals.calories * multiplier,
    protein: goals.protein * multiplier,
    carbs: goals.carbs * multiplier,
    fat: goals.fat * multiplier,
  }
  const percent = Math.round((total.calories / Math.max(1, target.calories)) * 100)
  const proteinGap = target.protein - total.protein
  const sugarHeavy = [...foods]
    .filter((food) => entries.some((entry) => entry.foodId === food.id))
    .sort((a, b) => b.sugar - a.sugar)[0]

  return (
    <Modal onClose={onClose} width="max-w-2xl">
      <div className="p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#73917a]">
              {isWeek ? 'Bilan sur 7 jours' : isMonth ? `Bilan de ${monthLabel}` : 'Bilan quotidien'}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">
              {isWeek ? 'Vue d’ensemble' : isMonth ? 'Vue mensuelle' : FULL_DAYS[summary.day ?? 0]}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-full bg-[#f1f3ef] p-2">
            <X size={17} />
          </button>
        </div>

        <div className="my-6 grid grid-cols-[1fr_auto] items-center gap-6 rounded-[22px] bg-[#315c46] p-5 text-white">
          <div>
            <p className="text-xs text-white/65">Énergie consommée</p>
            <p className="mt-1 text-4xl font-semibold tracking-[-0.05em]">
              {fmt(total.calories)}
              <span className="ml-2 text-sm font-normal text-white/60">
                / {fmt(target.calories)} kcal
              </span>
            </p>
          </div>
          <div className="grid h-20 w-20 place-items-center rounded-full border-[7px] border-white/20 text-lg font-bold">
            {percent}%
          </div>
        </div>

        {isWeek && (
          <div className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Objectif vs réalité</h3>
              <span className="flex items-center gap-1 text-[10px] text-[#8b948c]">
                <span className="h-2 w-2 rounded-full bg-[#315c46]" /> Consommé
              </span>
            </div>
            <div className="flex h-36 items-end gap-3 rounded-2xl border border-[#e1e5df] bg-[#fafbf8] px-4 pb-4 pt-6">
              {dailyTotals.map((day, index) => (
                <div key={DAYS[index]} className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="flex flex-1 items-end justify-center">
                    <span
                      className="w-full max-w-8 rounded-t-md bg-[#6f9b7a]"
                      style={{ height: `${Math.min(100, (day.calories / goals.calories) * 100)}%` }}
                    />
                  </div>
                  <span className="text-center text-[9px] font-semibold text-[#858e86]">
                    {DAYS[index]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {isMonth && (
          <div className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Répartition par période du mois</h3>
              <span className="text-[10px] text-[#8b948c]">Apports enregistrés</span>
            </div>
            <div className="flex h-36 items-end gap-3 rounded-2xl border border-[#e1e5df] bg-[#fafbf8] px-4 pb-4 pt-6">
              {monthlyWeekTotals.map((week, index) => (
                <div key={index} className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="flex flex-1 items-end justify-center">
                    <span className="w-full max-w-8 rounded-t-md bg-[#6f9b7a]" style={{ height: `${Math.min(100, (week.calories / Math.max(1, goals.calories * 7)) * 100)}%` }} />
                  </div>
                  <span className="text-center text-[9px] font-semibold text-[#858e86]">S{index + 1}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <NutrientRows nutrients={total} />

        <div className="mt-6 rounded-2xl border border-[#dfe5dc] bg-[#f6f9f5] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#315c46]">
            <Sparkles size={16} />
            Suggestion personnalisée
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#657068]">
            {proteinGap > 8
              ? `Il manque environ ${fmt(proteinGap)} g de protéines pour atteindre l’objectif. Ajoute du saumon, des œufs ou du yaourt nature.`
              : percent > 110
                ? `L’apport énergétique dépasse l’objectif. Réduis légèrement les portions${sugarHeavy ? `, notamment ${sugarHeavy.name.toLocaleLowerCase('fr')}` : ''}, et ajoute des légumes.`
                : 'Le rythme est proche de l’objectif. Continue avec des portions régulières et une bonne variété de légumes.'}
          </p>
        </div>
      </div>
    </Modal>
  )
}
