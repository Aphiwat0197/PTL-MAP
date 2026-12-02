import { useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { CampusViewport } from './components/CampusViewport';
import {
  CAMPUS_DIRECTORY_ENTRIES,
  CAMPUS_LOCATIONS,
  CampusDirectoryEntry,
  CampusLocation,
  CampusMenuCategoryId,
  MENU_TABS,
  OVERVIEW_CAMERA,
} from './data/campusLocations';

function formatClock(hourFloat: number): string {
  const totalMins = Math.round(hourFloat * 60);
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePhase(hour: number): { label: string; isNight: boolean } {
  if (hour >= 5.5 && hour < 8) return { label: 'ยามเช้า', isNight: false };
  if (hour >= 8 && hour < 16.5) return { label: 'กลางวัน', isNight: false };
  if (hour >= 16.5 && hour < 18.8) return { label: 'ยามเย็น', isNight: false };
  return { label: 'กลางคืน', isNight: true };
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CampusMenuCategoryId>('all');
  const [selectedDirectoryKey, setSelectedDirectoryKey] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<CampusLocation | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [timePanelOpen, setTimePanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [cameraRequest, setCameraRequest] = useState<{
    target: [number, number, number];
    cameraPos: [number, number, number];
    seq: number;
  }>({
    target: OVERVIEW_CAMERA.target,
    cameraPos: OVERVIEW_CAMERA.cameraPos,
    seq: 0,
  });

  const filteredDirectoryEntries = useMemo(() => {
    if (selectedCategory === 'all') return [];
    return CAMPUS_DIRECTORY_ENTRIES.filter((entry) => entry.category === selectedCategory);
  }, [selectedCategory]);

  const timePhase = getTimePhase(timeOfDay);
  const isNightUI = timePhase.isNight;

  const handleSelectLocation = (loc: CampusLocation, directoryKey: string | null = null) => {
    setSelectedLocation(loc);
    setSelectedDirectoryKey(directoryKey);
    setCameraRequest((prev) => ({
      target: loc.target,
      cameraPos: loc.cameraPos,
      seq: prev.seq + 1,
    }));
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleSelectDirectoryEntry = (entry: CampusDirectoryEntry) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === entry.locationId);
    if (loc) {
      handleSelectLocation(loc, entry.key);
    }
  };

  const handleOpenSidebar = () => {
    setSidebarOpen(true);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setTimePanelOpen(false);
    }
  };

  const handleOpenTimePanel = () => {
    setTimePanelOpen(true);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleResetOverview = () => {
    setSelectedLocation(null);
    setSelectedDirectoryKey(null);
    setCameraRequest((prev) => ({
      target: OVERVIEW_CAMERA.target,
      cameraPos: OVERVIEW_CAMERA.cameraPos,
      seq: prev.seq + 1,
    }));
  };

  const panelSurface = isNightUI
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/90'
    : 'bg-white/95 text-slate-800 border-slate-200/90';

  const mutedText = isNightUI ? 'text-slate-400' : 'text-slate-500';

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden">
      {/* Full-Viewport Interactive 3D Campus */}
      <CampusViewport
        locations={CAMPUS_LOCATIONS}
        selectedLocationId={selectedLocation?.id ?? null}
        cameraRequest={cameraRequest}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        onSelectLocation={handleSelectLocation}
      />

      {/* Top Bar: School Brand + Global View Actions */}
      <header className="pointer-events-none absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-2 sm:gap-4">
        <div
          className={`pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border shadow-lg transition-colors duration-200 min-w-0 ${panelSurface}`}
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xs sm:text-base font-bold tracking-tight whitespace-nowrap truncate">
              วิทยาลัยเทคนิคพัทลุง
            </h1>
            <p className={`hidden sm:block text-xs whitespace-nowrap truncate ${mutedText}`}>
              แผนที่ 3 มิติแบบโต้ตอบได้ · Phatthalung Technical College
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-2 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium shadow-md transition-colors whitespace-nowrap cursor-pointer ${panelSurface} ${
              isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
            title={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
          >
            {showLabels ? <Eye className="w-4 h-4 text-amber-500" /> : <EyeOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetOverview}
            className="flex items-center gap-1.5 px-2.5 py-2 sm:px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-medium shadow-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>ภาพรวม</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar Menu: Zone & Building Selector */}
      <aside className="pointer-events-none absolute top-17 left-3 bottom-3 sm:top-22 sm:left-4 sm:bottom-4 z-20 flex items-start">
        {sidebarOpen ? (
          <div
            className={`pointer-events-auto flex flex-col w-68 sm:w-74 max-h-full rounded-xl border shadow-xl transition-colors duration-200 overflow-hidden ${panelSurface}`}
          >
            {/* Sidebar Header */}
            <div
              className={`flex items-center justify-between px-4 py-3 border-b ${
                isNightUI ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-500 shrink-0" />
                <h2 className="font-display text-sm font-semibold whitespace-nowrap">
                  จุดสำคัญและอาคารเรียน
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="พับเมนูด้านซ้าย"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isNightUI ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div
              className={`flex flex-wrap gap-1.5 p-2 border-b ${
                isNightUI ? 'border-slate-800 bg-slate-950/50' : 'border-slate-100 bg-slate-50'
              }`}
            >
              {MENU_TABS.map((tab) => {
                const active = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-white shadow-sm'
                        : isNightUI
                          ? 'text-slate-300 hover:bg-slate-800 bg-slate-900/60'
                          : 'text-slate-600 hover:bg-white bg-white/70 border border-slate-200/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Directory List */}
            <nav className="campus-scroll flex-1 overflow-y-auto p-2 space-y-1">
              {selectedCategory === 'all'
                ? CAMPUS_LOCATIONS.map((loc) => {
                    const isSelected = selectedLocation?.id === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectLocation(loc)}
                        className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? isNightUI
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                            : isNightUI
                              ? 'hover:bg-slate-800/80 text-slate-200 border border-transparent'
                              : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0"
                          style={{ backgroundColor: loc.accentColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-[13px] font-semibold leading-snug truncate">
                            {loc.shortName}
                          </div>
                          <div className={`text-[11px] truncate mt-0.5 ${mutedText}`}>
                            {loc.zoneLabel} · {loc.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })
                : filteredDirectoryEntries.map((entry) => {
                    const isSelected = selectedDirectoryKey
                      ? selectedDirectoryKey === entry.key
                      : selectedLocation?.id === entry.locationId;
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => handleSelectDirectoryEntry(entry)}
                        className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? isNightUI
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                            : isNightUI
                              ? 'hover:bg-slate-800/80 text-slate-200 border border-transparent'
                              : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0"
                          style={{ backgroundColor: entry.accentColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-[13px] font-semibold leading-snug truncate">
                            {entry.title}
                          </div>
                          <div className={`text-[11px] truncate mt-0.5 ${mutedText}`}>
                            {entry.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
            </nav>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleOpenSidebar}
            className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border shadow-lg text-xs font-semibold cursor-pointer transition-colors ${panelSurface} ${
              isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
          >
            <Compass className="w-4 h-4 text-amber-500" />
            <span>รายชื่ออาคาร</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </aside>

      {/* Right Side Panel: Day / Night Time Control */}
      <aside className="pointer-events-none absolute top-17 right-3 sm:top-22 sm:right-4 z-20 flex justify-end">
        {timePanelOpen ? (
          <div
            className={`pointer-events-auto w-60 sm:w-64 rounded-xl border shadow-xl p-3.5 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                {isNightUI ? (
                  <Moon className="w-4 h-4 text-amber-400 shrink-0" />
                ) : timeOfDay >= 16.5 ? (
                  <Sunset className="w-4 h-4 text-orange-500 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span className="font-display text-xs font-semibold whitespace-nowrap truncate">
                  ช่วงเวลา · {timePhase.label}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs font-semibold tabular-nums text-amber-500">
                  {formatClock(timeOfDay)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimePanelOpen(false)}
                  aria-label="พับแท็บช่วงเวลา"
                  title="พับแท็บช่วงเวลา"
                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                    isNightUI
                      ? 'hover:bg-slate-800 text-slate-400'
                      : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          {/* Time Slider */}
          <div className="mb-3">
            <input
              type="range"
              min={5}
              max={23.5}
              step={0.1}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              aria-label="ปรับเวลา กลางวัน กลางคืน"
              className="time-slider w-full"
              style={{
                background:
                  'linear-gradient(90deg, #1e293b 0%, #fb923c 18%, #38bdf8 45%, #fbbf24 68%, #f97316 80%, #0f172a 100%)',
                borderRadius: '9999px',
                height: '8px',
              }}
            />
            <div className={`flex justify-between text-[10px] mt-1.5 tabular-nums ${mutedText}`}>
              <span>05:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:30</span>
            </div>
          </div>

          {/* Quick Day / Sunset / Night Presets */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setTimeOfDay(10.5)}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay >= 7.5 && timeOfDay < 16
                  ? 'bg-sky-500 text-white shadow-sm'
                  : isNightUI
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Sunrise className="w-3.5 h-3.5" />
              <span>กลางวัน</span>
            </button>
            <button
              type="button"
              onClick={() => setTimeOfDay(17.6)}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay >= 16 && timeOfDay < 18.8
                  ? 'bg-orange-500 text-white shadow-sm'
                  : isNightUI
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Sunset className="w-3.5 h-3.5" />
              <span>ยามเย็น</span>
            </button>
            <button
              type="button"
              onClick={() => setTimeOfDay(21.0)}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isNightUI
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>กลางคืน</span>
            </button>
          </div>

            <p className={`text-[11px] mt-2.5 leading-relaxed ${mutedText}`}>
              {isNightUI
                ? 'เปิดไฟส่องสว่างในอาคารและเสาไฟถนนรอบวิทยาลัยแล้ว'
                : 'เลื่อนแถบเพื่อชมแสงยามเย็นและไฟส่องสว่างตอนกลางคืน'}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleOpenTimePanel}
            aria-label="เปิดแท็บช่วงเวลา"
            className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border shadow-lg text-xs font-semibold cursor-pointer transition-colors ${panelSurface} ${
              isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            {isNightUI ? (
              <Moon className="w-4 h-4 text-amber-400 shrink-0" />
            ) : timeOfDay >= 16.5 ? (
              <Sunset className="w-4 h-4 text-orange-500 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span>ช่วงเวลา</span>
            <span className="tabular-nums text-amber-500">{formatClock(timeOfDay)}</span>
          </button>
        )}
      </aside>

      {/* Bottom Selected Building Info Card OR Navigation Hint */}
      <div className="pointer-events-none absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(460px,94vw)]">
        {selectedLocation ? (
          <section
            className={`pointer-events-auto rounded-xl border shadow-2xl p-4 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm"
                  style={{ backgroundColor: selectedLocation.accentColor }}
                >
                  <MapPin className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className={`text-[11px] font-medium ${mutedText}`}>
                    {selectedLocation.zoneLabel} · {selectedLocation.subtitle}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold leading-snug mt-0.5">
                    {selectedLocation.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLocation(null)}
                aria-label="ปิดรายละเอียด"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isNightUI ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className={`mt-3 space-y-1 text-xs leading-relaxed ${isNightUI ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedLocation.details.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div
              className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 ${
                isNightUI ? 'border-slate-800' : 'border-slate-200/70'
              }`}
            >
              <span className={`text-[11px] ${mutedText}`}>
                ลากเพื่อหมุนดูรอบอาคารได้ 360°
              </span>
              <button
                type="button"
                onClick={handleResetOverview}
                className="text-xs font-semibold text-amber-600 hover:text-amber-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                กลับสู่มุมมองภาพรวม →
              </button>
            </div>
          </section>
        ) : (
          <div
            className={`pointer-events-auto mx-auto w-fit max-w-full px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border shadow-md text-[11px] sm:text-xs text-center sm:whitespace-nowrap ${panelSurface}`}
          >
            <span className="sm:hidden">
              ลากหมุน 360° · จีบนิ้วเพื่อซูม · แตะป้ายชื่อเพื่อเข้าชมอาคาร
            </span>
            <span className="hidden sm:inline">
              ลากเพื่อหมุน 360° · เลื่อนเพื่อซูม · คลิกขวาเพื่อเลื่อน · คลิกป้ายชื่อเพื่อเข้าชมอาคาร
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
