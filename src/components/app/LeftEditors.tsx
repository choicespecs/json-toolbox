import { useEffect, useRef, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Braces, FileJson, FolderOpen, FlaskConical, ChevronLeft, ChevronRight, Plus, X } from "lucide-react"
import type { Doc } from "@/types"
import { JsonEditor } from "@/components/app/JsonEditor"

const sample = JSON.stringify({
  project: "Orbital",
  active: true,
  version: 3,
  crew: [
    { name: "Ada", role: "Pilot" },
    { name: "Kai", role: "Engineer" },
  ],
  telemetry: { altitude: 408, unit: "km" },
}, null, 2)

type LeftEditorsProps = {
  docs: Doc[]
  active: string
  onActiveChange: (id: string) => void
  onAddTab: () => void
  onCloseTab: (id: string) => void
  onSetText: (id: string, text: string) => void
  onSetDiffText: (id: string, text: string) => void
  showDiff: boolean
}

export function LeftEditors({
  docs,
  active,
  onActiveChange,
  onAddTab,
  onCloseTab,
  onSetText,
  onSetDiffText,
  showDiff,
}: LeftEditorsProps) {
  const file = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const stripRef = useRef<HTMLDivElement | null>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const updateScrollAffordances = () => {
    const el = stripRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanLeft(scrollLeft > 2)
    setCanRight(scrollLeft + clientWidth < scrollWidth - 2)
  }

  useEffect(() => {
    updateScrollAffordances()
    const el = stripRef.current
    if (!el) return
    const onScroll = () => updateScrollAffordances()
    el.addEventListener("scroll", onScroll)
    const onResize = () => updateScrollAffordances()
    window.addEventListener("resize", onResize)
    return () => {
      el.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  useEffect(() => { updateScrollAffordances() }, [docs])

  return (
    <Tabs value={active} onValueChange={(val) => onActiveChange(val)} className="flex flex-col gap-0 flex-1 min-h-0">
      <div className="flex items-center border-b gap-1">
        <div className="shrink-0 pl-2 has-disabled:hidden">
          <Button type="button" size="icon" variant="ghost" className="h-7 w-7"
            onClick={() => {
              const el = stripRef.current
              if (el) el.scrollBy({ left: -Math.floor(el.clientWidth * 0.9), behavior: "smooth" })
            }}
            disabled={!canLeft}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>

        <div ref={stripRef} className="flex-1 min-w-0 overflow-x-auto">
          <TabsList className="flex h-11 bg-transparent p-0 px-2 gap-1 whitespace-nowrap">
            {docs.map((d) => (
              <div key={d.id} className="inline-flex">
                <TabsTrigger value={d.id} className="group relative rounded-t px-3 py-2 data-[state=active]:bg-accent data-[state=active]:text-primary">
                  <FileJson size={15}/> <span className="max-w-[8rem] truncate">{d.title}</span>
                  <span
                    className="ml-2 h-5 w-5 opacity-60 hover:opacity-100 cursor-pointer inline-flex items-center justify-center"
                    onClick={(e) => { e.stopPropagation(); onCloseTab(d.id) }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Close ${d.title}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </span>
                </TabsTrigger>
              </div>
            ))}
          </TabsList>
        </div>

        <div className="shrink-0 has-disabled:hidden">
          <Button type="button" size="icon" variant="ghost" className="h-7 w-7"
            onClick={() => {
              const el = stripRef.current
              if (el) el.scrollBy({ left: Math.floor(el.clientWidth * 0.9), behavior: "smooth" })
            }}
            disabled={!canRight}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="px-2 shrink-0">
          <Button size="sm" variant="outline" onClick={onAddTab}>
            <Plus className="mr-1 h-4 w-4" /> New
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden min-h-0">
        {docs.map((d) => (
          <TabsContent key={d.id} value={d.id} className="h-full m-0">
            {!showDiff ? (
              <div className="relative h-full overflow-hidden" onFocus={e => setFocused(e.target.isContentEditable)} onBlur={() => setFocused(false)}>
                <JsonEditor
                  value={d.text}
                  onChange={(v) => onSetText(d.id, v)}
                />
                {!d.text && !focused && (
                  <div className="welcome absolute inset-0 grid place-content-center justify-items-center pointer-events-none">
                    <div className="paper"><Braces size={38} /></div>
                    <h2 className="text-xl font-semibold tracking-tight">Start with JSON</h2>
                    <p className="text-sm text-muted-foreground mt-1 mb-5">Click the editor to type or paste JSON.</p>
                    <div className="flex gap-2 pointer-events-auto">
                      <Button onClick={() => file.current?.click()}><FolderOpen/>Open file</Button>
                      <input hidden ref={file} type="file" accept=".json,application/json" onChange={async e => {
                        const selected = e.target.files?.[0]
                        e.target.value = ""
                        if (!selected) return
                        try { onSetText(d.id, await selected.text()) }
                        catch { alert("Could not read the selected file.") }
                      }}/>
                      <Button variant="outline" onClick={() => onSetText(d.id, sample)}><FlaskConical/>Load sample</Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-rows-2 gap-3 p-2 h-full min-h-0">
                <div className="border rounded-md overflow-hidden min-h-0">
                  <JsonEditor
                    value={d.text}
                    onChange={(v) => onSetText(d.id, v)}
                    placeholder='{"source":"baseline JSON"}'
                  />
                </div>
                <div className="border rounded-md overflow-hidden min-h-0">
                  <JsonEditor
                    value={d.diffText ?? ""}
                    onChange={(v) => onSetDiffText(d.id, v)}
                    placeholder='{"target":"JSON to compare"}'
                  />
                </div>
              </div>
            )}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  )
}
