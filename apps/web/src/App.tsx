import { GlobeView } from './components/GlobeView'
import { LeftPanel } from './components/panels/LeftPanel'
import { RightPanel } from './components/panels/RightPanel'
import { TimelineBar } from './components/TimelineBar'
import { TopBar } from './components/TopBar'

export default function App() {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-bg">
      <TopBar />

      <main className="relative flex min-h-0 flex-1">
        <LeftPanel />
        <div className="relative min-w-0 flex-1">
          <GlobeView />
        </div>
        <RightPanel />
      </main>

      <TimelineBar />
    </div>
  )
}
