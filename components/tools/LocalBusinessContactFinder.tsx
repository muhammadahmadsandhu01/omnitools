'use client';

import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useDeferredValue,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Mail,
  Phone,
  Globe,
  Download,
  Copy,
  Check,
  Trash2,
  Upload,
  Sparkles,
  Filter,
  FileSpreadsheet,
  FileText,
  FileJson,
  Contact,
  Code2,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Navigation,
  Building2,
  X,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Undo2,
} from 'lucide-react';

import '@/styles/kivaro-tokens.css';

import {
  PROFESSION_REGISTRY,
  CITY_PRESETS,
  COUNTRY_DIAL_META,
  INDUSTRY_SECTOR_LABELS,
  SAMPLE_BUSINESS_DATASETS,
  MAX_SAFE_PASTE_BYTES,
  buildOverpassBusinessQuery,
  fetchLiveOverpassBusinesses,
  resolveCityCoordinatesViaNominatim,
  extractContactsFromUnstructuredInput,
  mergeAndDeduplicateRecords,
  getDefaultContactFilterOptions,
  filterAndAnalyzeContacts,
  formatEmailsOnlyOutput,
  formatPhonesOnlyOutput,
  verifyEmailDomainMx,
  verifyDomainsMxBatch,
  exportBusinessContactsCsv,
  exportBusinessContactsCrmCsv,
  exportBusinessContactsJson,
  exportBusinessContactsVCard,
  exportBusinessContactsGeoJson,
  exportBusinessContactsXlsx,
  type IndustrySectorId,
  type OutputViewMode,
  type EmailCopyFormat,
  type PhoneCopyFormat,
  type SupportedCountryCode,
  type BusinessContactRecord,
  type ContactFilterOptions,
} from '@/lib/localBusinessContactEngine';

type InputEngineTab = 'live_city_search' | 'smart_paste_enricher';
type RecordSortMode =
  | 'completeness_desc'
  | 'distance_asc'
  | 'name_asc'
  | 'contacts_desc';

interface UndoClearSnapshot {
  rawPasteText: string;
  liveOverpassRecords: BusinessContactRecord[];
  excludedRecordIds: string[];
  isUsingInitialSample: boolean;
}

const DEFAULT_ALL_PROFESSION_IDS: string[] = [
  'dentist',
  'doctors_clinic',
  'hospital',
  'pharmacy',
  'plumber',
  'electrician',
  'hvac_cooling',
  'lawyer_legal',
  'accountant_tax',
  'real_estate',
  'software_it',
  'restaurant_cafe',
];

function parseFiniteCoord(raw: string, fallback: number): number {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getSafeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)
      ? `https://${trimmed}`
      : '';
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function LocalBusinessContactFinder() {
  // 1. Active Input Engine Tab
  const [activeEngineTab, setActiveEngineTab] =
    useState<InputEngineTab>('live_city_search');

  // 2. Engine 1 State (Live City & Profession Overpass Search)
  const [selectedCityPresetId, setSelectedCityPresetId] =
    useState<string>('pk-multan');
  const [customCityName, setCustomCityName] = useState<string>('Multan');
  const [customCountryName, setCustomCountryName] =
    useState<string>('Pakistan');
  const [customLat, setCustomLat] = useState<string>('30.1575');
  const [customLon, setCustomLon] = useState<string>('71.5249');
  const [radiusKm, setRadiusKm] = useState<number>(15);
  const [maxOverpassResults, setMaxOverpassResults] = useState<number>(250);
  const [liveProfessionId, setLiveProfessionId] = useState<string>('all');
  const [mergeLiveResults, setMergeLiveResults] = useState<boolean>(true);
  const [onlyWithContact, setOnlyWithContact] = useState<boolean>(false);
  const [showAdvancedQuery, setShowAdvancedQuery] = useState<boolean>(false);
  const [showQualityDrawer, setShowQualityDrawer] = useState<boolean>(false);
  const overpassAbortRef = useRef<AbortController | null>(null);
  const locateAbortRef = useRef<AbortController | null>(null);
  const [isFetchingLive, setIsFetchingLive] = useState<boolean>(false);
  const [liveStatusMessage, setLiveStatusMessage] = useState<string>('');
  const [liveErrorMessage, setLiveErrorMessage] = useState<string>('');
  const [activeEndpointUsed, setActiveEndpointUsed] = useState<string>('');

  // 3. Engine 2 State (Smart Copy-Paste / File Enricher)
  const [rawPasteText, setRawPasteText] = useState<string>(
    SAMPLE_BUSINESS_DATASETS[0].rawPasteSample
  );
  const [isUsingInitialSample, setIsUsingInitialSample] =
    useState<boolean>(true);
  const deferredPasteText = useDeferredValue(rawPasteText);
  const [liveOverpassRecords, setLiveOverpassRecords] = useState<
    BusinessContactRecord[]
  >([]);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 4. Filter, Sort, Pagination & Output View Mode State
  const [filterOptions, setFilterOptions] = useState<ContactFilterOptions>(
    getDefaultContactFilterOptions
  );
  const [sortMode, setSortMode] = useState<RecordSortMode>('completeness_desc');
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [outputViewMode, setOutputViewMode] =
    useState<OutputViewMode>('complete_profiles');
  const [emailCopyFormat, setEmailCopyFormat] =
    useState<EmailCopyFormat>('plain_newline');
  const [phoneCopyFormat, setPhoneCopyFormat] =
    useState<PhoneCopyFormat>('e164_newline');

  // 5. Copy, Undo & MX Verification Feedback State
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revokeTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const engineTabRefs = useRef<Record<InputEngineTab, HTMLButtonElement | null>>({
    live_city_search: null,
    smart_paste_enricher: null,
  });
  const outputTabRefs = useRef<Record<OutputViewMode, HTMLButtonElement | null>>({
    complete_profiles: null,
    emails_only: null,
    phones_only: null,
    overpass_ql: null,
  });
  const [undoClearSnapshot, setUndoClearSnapshot] =
    useState<UndoClearSnapshot | null>(null);
  const [mxCheckMap, setMxCheckMap] = useState<
    Record<string, { checking: boolean; hasMx?: boolean; records?: string[] }>
  >({});
  const [isBatchVerifyingMx, setIsBatchVerifyingMx] = useState<boolean>(false);
  const [batchMxProgress, setBatchMxProgress] = useState<string>('');
  const [excludedRecordIds, setExcludedRecordIds] = useState<string[]>([]);

  useEffect(() => {
    const timers = revokeTimersRef.current;
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      for (const t of timers) clearTimeout(t);
      timers.clear();
      overpassAbortRef.current?.abort();
      locateAbortRef.current?.abort();
    };
  }, []);

  // Sync City Preset Selection
  const activeCityPreset = useMemo(
    () =>
      CITY_PRESETS.find((c) => c.id === selectedCityPresetId) ||
      CITY_PRESETS[0],
    [selectedCityPresetId]
  );

  const handleSelectCityPreset = useCallback((presetId: string) => {
    setSelectedCityPresetId(presetId);
    const found = CITY_PRESETS.find((c) => c.id === presetId);
    if (found) {
      setCustomCityName(found.name);
      setCustomCountryName(found.countryName);
      setCustomLat(String(found.latitude));
      setCustomLon(String(found.longitude));
      setRadiusKm(found.defaultRadiusKm);
      setFilterOptions((prev) => ({
        ...prev,
        defaultCountryCode: found.countryCode,
      }));
    }
  }, []);

  // Build Overpass QL preview
  const generatedOverpassQl = useMemo(() => {
    const lat = parseFiniteCoord(customLat, activeCityPreset.latitude);
    const lon = parseFiniteCoord(customLon, activeCityPreset.longitude);
    const profIds =
      liveProfessionId === 'all' ? DEFAULT_ALL_PROFESSION_IDS : [liveProfessionId];
    return buildOverpassBusinessQuery({
      latitude: lat,
      longitude: lon,
      radiusKm,
      professionIds: profIds,
      maxResults: maxOverpassResults,
      onlyWithContact,
    });
  }, [
    customLat,
    customLon,
    activeCityPreset,
    radiusKm,
    maxOverpassResults,
    liveProfessionId,
    onlyWithContact,
  ]);

  // Parse Engine 2 pasted text and merge with Engine 1 live Overpass records
  const extractionResult = useMemo(() => {
    const pastedRecords = extractContactsFromUnstructuredInput(
      deferredPasteText,
      {
        defaultCity: customCityName || activeCityPreset.name,
        defaultCountryName: customCountryName || activeCityPreset.countryName,
        defaultCountryCode: filterOptions.defaultCountryCode,
        fallbackProfessionId:
          liveProfessionId === 'all' ? 'doctors_clinic' : liveProfessionId,
      }
    );

    const excludedSet = new Set(excludedRecordIds);
    const combined = mergeAndDeduplicateRecords(
      liveOverpassRecords,
      pastedRecords
    ).filter((r) => !excludedSet.has(r.id));

    return filterAndAnalyzeContacts(
      combined,
      filterOptions,
      generatedOverpassQl,
      activeEndpointUsed
    );
  }, [
    deferredPasteText,
    liveOverpassRecords,
    excludedRecordIds,
    customCityName,
    customCountryName,
    activeCityPreset,
    filterOptions,
    liveProfessionId,
    generatedOverpassQl,
    activeEndpointUsed,
  ]);

  // Sort filtered records
  const sortedFilteredRecords = useMemo(() => {
    const list = [...extractionResult.filteredRecords];
    switch (sortMode) {
      case 'distance_asc':
        return list.sort((a, b) => {
          const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
          const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
          if (da !== db) return da - db;
          return b.completenessScore - a.completenessScore;
        });
      case 'name_asc':
        return list.sort((a, b) => a.businessName.localeCompare(b.businessName));
      case 'contacts_desc':
        return list.sort((a, b) => {
          const ca = a.emails.length + a.phones.length;
          const cb = b.emails.length + b.phones.length;
          if (ca !== cb) return cb - ca;
          return b.completenessScore - a.completenessScore;
        });
      case 'completeness_desc':
      default:
        return list;
    }
  }, [extractionResult.filteredRecords, sortMode]);

  // Pagination slice
  const totalPages = useMemo(() => {
    if (pageSize <= 0 || sortedFilteredRecords.length === 0) return 1;
    return Math.max(1, Math.ceil(sortedFilteredRecords.length / pageSize));
  }, [sortedFilteredRecords.length, pageSize]);

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRecords = useMemo(() => {
    if (pageSize <= 0) return sortedFilteredRecords;
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedFilteredRecords.slice(start, start + pageSize);
  }, [sortedFilteredRecords, pageSize, safeCurrentPage]);

  // Distinct cities & professions present in the current dataset
  const availableCities = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of extractionResult.records) {
      if (r.city) {
        map.set(r.city, (map.get(r.city) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [extractionResult.records]);

  const availableProfessions = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const r of extractionResult.records) {
      const curr = map.get(r.professionId);
      if (curr) {
        curr.count += 1;
      } else {
        map.set(r.professionId, { label: r.professionLabel, count: 1 });
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [extractionResult.records]);

  // Source & MX quality telemetry for collapsible drawer
  const qualitySummary = useMemo(() => {
    let osmCount = 0;
    let pastedCount = 0;
    let mxVerified = 0;
    let mxFailed = 0;
    let mxUnchecked = 0;
    const seenDomains = new Set<string>();

    for (const r of extractionResult.filteredRecords) {
      if (r.sourceType === 'osm_overpass_live') osmCount++;
      else pastedCount++;

      for (const e of r.emails) {
        const d = e.domain.toLowerCase();
        if (!seenDomains.has(d)) {
          seenDomains.add(d);
          const st = mxCheckMap[d];
          if (st && !st.checking && st.hasMx === true) mxVerified++;
          else if (st && !st.checking && st.hasMx === false) mxFailed++;
          else mxUnchecked++;
        }
      }
    }
    return { osmCount, pastedCount, mxVerified, mxFailed, mxUnchecked };
  }, [extractionResult.filteredRecords, mxCheckMap]);

  // Formatted outputs for Emails Only and Phones Only modes
  const emailsOnlyText = useMemo(
    () =>
      formatEmailsOnlyOutput(
        sortedFilteredRecords,
        emailCopyFormat,
        filterOptions.corporateEmailOnly
      ),
    [sortedFilteredRecords, emailCopyFormat, filterOptions.corporateEmailOnly]
  );

  const phonesOnlyText = useMemo(
    () =>
      formatPhonesOnlyOutput(
        sortedFilteredRecords,
        phoneCopyFormat,
        filterOptions.mobileWhatsappOnly
      ),
    [sortedFilteredRecords, phoneCopyFormat, filterOptions.mobileWhatsappOnly]
  );

  // Handler: 1-Click Worldwide City Geocoding via OpenStreetMap Nominatim
  const handleLocateCustomCity = useCallback(async () => {
    const query = customCityName.trim();
    if (!query) return;
    locateAbortRef.current?.abort();
    const controller = new AbortController();
    locateAbortRef.current = controller;

    setIsFetchingLive(true);
    setLiveErrorMessage('');
    setLiveStatusMessage(
      `Locating "${query}" worldwide via OpenStreetMap Nominatim...`
    );
    try {
      const geo = await resolveCityCoordinatesViaNominatim(
        query,
        '',
        controller.signal
      );
      if (controller.signal.aborted) {
        setLiveStatusMessage('City lookup cancelled.');
        return;
      }
      if (!geo) {
        setLiveErrorMessage(
          `Could not find coordinates for "${query}". Try adding the country name (e.g., "Ashiya, Japan" or "Austin, USA").`
        );
        setLiveStatusMessage('');
        return;
      }
      setCustomCityName(geo.resolvedCityName);
      setCustomCountryName(geo.resolvedCountryName);
      setCustomLat(String(geo.latitude));
      setCustomLon(String(geo.longitude));
      if (geo.resolvedCountryCode) {
        setFilterOptions((prev) => ({
          ...prev,
          defaultCountryCode: geo.resolvedCountryCode!,
        }));
      }
      setLiveStatusMessage(
        `Located ${geo.resolvedCityName}, ${geo.resolvedCountryName} (${geo.latitude}, ${geo.longitude}). Click "Fetch Live Businesses" to query POIs.`
      );
    } finally {
      if (locateAbortRef.current === controller) {
        locateAbortRef.current = null;
      }
      setIsFetchingLive(false);
    }
  }, [customCityName]);

  // Handler: Trigger Live Overpass Query
  const handleRunLiveCityQuery = useCallback(async () => {
    setIsFetchingLive(true);
    setLiveErrorMessage('');
    setUndoClearSnapshot(null);

    let targetCity = customCityName.trim() || activeCityPreset.name;
    let targetCountry =
      customCountryName.trim() || activeCityPreset.countryName;
    let targetCountryCode = filterOptions.defaultCountryCode;
    let lat = parseFiniteCoord(customLat, activeCityPreset.latitude);
    let lon = parseFiniteCoord(customLon, activeCityPreset.longitude);

    overpassAbortRef.current?.abort();
    const controller = new AbortController();
    overpassAbortRef.current = controller;

    // Auto-geocode custom typed city if coordinates still match preset
    if (
      targetCity.toLowerCase() !== activeCityPreset.name.toLowerCase() &&
      Math.abs(lat - activeCityPreset.latitude) < 0.0001 &&
      Math.abs(lon - activeCityPreset.longitude) < 0.0001
    ) {
      setLiveStatusMessage(`Resolving GPS coordinates for ${targetCity}...`);
      const geo = await resolveCityCoordinatesViaNominatim(
        targetCity,
        '',
        controller.signal
      );
      if (controller.signal.aborted) {
        setLiveStatusMessage('Live OpenStreetMap query cancelled.');
        setIsFetchingLive(false);
        return;
      }
      if (geo) {
        lat = geo.latitude;
        lon = geo.longitude;
        targetCity = geo.resolvedCityName;
        targetCountry = geo.resolvedCountryName;
        setCustomLat(String(geo.latitude));
        setCustomLon(String(geo.longitude));
        setCustomCountryName(geo.resolvedCountryName);
        if (geo.resolvedCountryCode) {
          targetCountryCode = geo.resolvedCountryCode;
          setFilterOptions((prev) => ({
            ...prev,
            defaultCountryCode: geo.resolvedCountryCode!,
          }));
        }
      }
    }

    setLiveStatusMessage(
      `Querying OpenStreetMap Overpass API around ${targetCity} (${radiusKm} km radius, max ${maxOverpassResults})...`
    );
    const profIds =
      liveProfessionId === 'all' ? DEFAULT_ALL_PROFESSION_IDS : [liveProfessionId];

    try {
      const res = await fetchLiveOverpassBusinesses({
        latitude: lat,
        longitude: lon,
        radiusKm,
        professionIds: profIds,
        cityName: targetCity,
        countryName: targetCountry,
        countryCode: targetCountryCode,
        maxResults: maxOverpassResults,
        onlyWithContact,
        signal: controller.signal,
      });

      if (isUsingInitialSample) {
        setRawPasteText('');
        setIsUsingInitialSample(false);
      }

      setActiveEndpointUsed(res.endpointUsed);
      setLiveOverpassRecords((prev) =>
        mergeLiveResults && !isUsingInitialSample
          ? mergeAndDeduplicateRecords(res.records, prev)
          : res.records
      );
      setCurrentPage(1);

      if (liveProfessionId !== 'all') {
        setFilterOptions((prev) => ({
          ...prev,
          selectedProfessionId: liveProfessionId,
        }));
      }

      setLiveStatusMessage(
        `Fetched ${res.records.length} live mapped businesses in ${targetCity} via ${new URL(res.endpointUsed).hostname}.`
      );
    } catch (err) {
      if (controller.signal.aborted) {
        setLiveErrorMessage('');
        setLiveStatusMessage('Live OpenStreetMap query cancelled.');
      } else {
        setLiveErrorMessage(
          `Live Overpass query could not reach the public endpoint (${err instanceof Error ? err.message : 'Network error'}). You can still use the Smart Paste Enricher tab or retry in a few seconds.`
        );
        setLiveStatusMessage('');
      }
    } finally {
      if (overpassAbortRef.current === controller) {
        overpassAbortRef.current = null;
      }
      setIsFetchingLive(false);
    }
  }, [
    customCityName,
    customCountryName,
    customLat,
    customLon,
    activeCityPreset,
    radiusKm,
    maxOverpassResults,
    liveProfessionId,
    filterOptions.defaultCountryCode,
    mergeLiveResults,
    onlyWithContact,
    isUsingInitialSample,
  ]);

  const handleCancelLiveQuery = useCallback(() => {
    overpassAbortRef.current?.abort();
    locateAbortRef.current?.abort();
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+Enter to fetch in Engine 1, Esc to cancel live query
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFetchingLive) {
        e.preventDefault();
        handleCancelLiveQuery();
      } else if (
        (e.metaKey || e.ctrlKey) &&
        e.key === 'Enter' &&
        activeEngineTab === 'live_city_search' &&
        !isFetchingLive
      ) {
        e.preventDefault();
        void handleRunLiveCityQuery();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeEngineTab,
    isFetchingLive,
    handleCancelLiveQuery,
    handleRunLiveCityQuery,
  ]);

  // Handler: Load Sample Preset
  const handleLoadSamplePreset = useCallback(
    (sampleId: string) => {
      const sample = SAMPLE_BUSINESS_DATASETS.find((s) => s.id === sampleId);
      if (!sample) return;
      handleSelectCityPreset(sample.cityPresetId);
      setRawPasteText(sample.rawPasteSample);
      setExcludedRecordIds([]);
      setUndoClearSnapshot(null);
      setIsUsingInitialSample(false);
      setCurrentPage(1);
      setFilterOptions((prev) => ({
        ...prev,
        selectedSector: 'all',
        selectedProfessionId: 'all',
        selectedCityFilter: 'all',
        minCompletenessScore: 0,
      }));
      setLiveStatusMessage(`Loaded sample dataset: ${sample.label}`);
      setLiveErrorMessage('');
    },
    [handleSelectCityPreset]
  );

  // Handler: Non-destructive Clear All + Undo Clear
  const handleClearAll = useCallback(() => {
    if (
      rawPasteText.trim() ||
      liveOverpassRecords.length > 0 ||
      excludedRecordIds.length > 0
    ) {
      setUndoClearSnapshot({
        rawPasteText,
        liveOverpassRecords,
        excludedRecordIds,
        isUsingInitialSample,
      });
    }
    setRawPasteText('');
    setLiveOverpassRecords([]);
    setExcludedRecordIds([]);
    setIsUsingInitialSample(false);
    setCurrentPage(1);
    setLiveStatusMessage('Cleared all workspace records.');
    setLiveErrorMessage('');
  }, [
    rawPasteText,
    liveOverpassRecords,
    excludedRecordIds,
    isUsingInitialSample,
  ]);

  const handleUndoClear = useCallback(() => {
    if (!undoClearSnapshot) return;
    setRawPasteText(undoClearSnapshot.rawPasteText);
    setLiveOverpassRecords(undoClearSnapshot.liveOverpassRecords);
    setExcludedRecordIds(undoClearSnapshot.excludedRecordIds);
    setIsUsingInitialSample(undoClearSnapshot.isUsingInitialSample);
    setUndoClearSnapshot(null);
    setLiveStatusMessage('Restored previous workspace records.');
    setLiveErrorMessage('');
  }, [undoClearSnapshot]);

  // Handler: Copy to Clipboard with execCommand fallback & timer cleanup
  const handleCopy = useCallback(async (text: string, key: string) => {
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } else {
      setLiveErrorMessage(
        'Clipboard access was blocked by your browser. Select the text manually to copy.'
      );
    }
  }, []);

  // Handler: Guarded Paste Textarea Change (15 MB cap)
  const handlePasteTextChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const nextVal = e.target.value;
      if (nextVal.length * 4 > MAX_SAFE_PASTE_BYTES) {
        const byteLen = new Blob([nextVal]).size;
        if (byteLen > MAX_SAFE_PASTE_BYTES) {
          setLiveErrorMessage(
            `Pasted text (${(byteLen / (1024 * 1024)).toFixed(1)} MB) exceeds the 15 MB local browser safety limit. Split the file into smaller batches.`
          );
          return;
        }
      }
      setLiveErrorMessage('');
      setUndoClearSnapshot(null);
      setIsUsingInitialSample(false);
      setRawPasteText(nextVal);
      setCurrentPage(1);
    },
    []
  );

  // Handler: File Upload (.txt, .html, .csv, .json, .vcf)
  const processUploadedFile = useCallback(
    (file: File) => {
      if (file.size > MAX_SAFE_PASTE_BYTES) {
        setLiveErrorMessage(
          'File exceeds the 15 MB local browser safety limit.'
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = typeof e.target?.result === 'string' ? e.target.result : '';
        const existingBytes =
          rawPasteText.trim() && !isUsingInitialSample
            ? new Blob([rawPasteText]).size
            : 0;
        const incomingBytes = new Blob([text]).size;
        if (existingBytes + incomingBytes > MAX_SAFE_PASTE_BYTES) {
          setLiveErrorMessage(
            'Combined workspace text would exceed the 15 MB browser safety limit. Clear existing text before importing.'
          );
          return;
        }
        const combined =
          rawPasteText.trim() && !isUsingInitialSample
            ? `${rawPasteText}\n\n${text}`
            : text;
        setIsUsingInitialSample(false);
        setUndoClearSnapshot(null);
        setRawPasteText(combined);
        setActiveEngineTab('smart_paste_enricher');
        setCurrentPage(1);
        setLiveErrorMessage('');
        setLiveStatusMessage(
          `Imported ${file.name} (${(file.size / 1024).toFixed(1)} KB) locally.`
        );
      };
      reader.readAsText(file);
    },
    [isUsingInitialSample, rawPasteText]
  );

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processUploadedFile(file);
      e.target.value = '';
    },
    [processUploadedFile]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file) processUploadedFile(file);
    },
    [processUploadedFile]
  );

  // Handler: Verify Domain MX via Cloudflare DoH
  const handleVerifyDomainMx = useCallback(async (domain: string) => {
    setMxCheckMap((prev) => ({
      ...prev,
      [domain]: { checking: true },
    }));
    const res = await verifyEmailDomainMx(domain);
    setMxCheckMap((prev) => ({
      ...prev,
      [domain]: {
        checking: false,
        hasMx: res.hasMx,
        records: res.mxRecords,
      },
    }));
  }, []);

  const mxStatusMap = useMemo(() => {
    const out: Record<string, boolean | undefined> = {};
    for (const [dom, st] of Object.entries(mxCheckMap)) {
      if (!st.checking && typeof st.hasMx === 'boolean') {
        out[dom.toLowerCase()] = st.hasMx;
      }
    }
    return out;
  }, [mxCheckMap]);

  const handleBatchVerifyMx = useCallback(async () => {
    const domains = Array.from(
      new Set(
        extractionResult.filteredRecords
          .flatMap((r) => r.emails.map((e) => e.domain.toLowerCase()))
          .filter((d) => d && d.includes('.'))
      )
    );
    if (domains.length === 0) return;
    setIsBatchVerifyingMx(true);
    setBatchMxProgress(`Checking 0 / ${domains.length}...`);
    try {
      await verifyDomainsMxBatch(domains, 5, (completed, total, res) => {
        setBatchMxProgress(`Checking ${completed} / ${total}...`);
        setMxCheckMap((prev) => ({
          ...prev,
          [res.domain]: {
            checking: false,
            hasMx: res.hasMx,
            records: res.mxRecords,
          },
        }));
      });
      setLiveStatusMessage(
        `Verified MX records for ${domains.length} unique domain(s) via Cloudflare DoH.`
      );
    } finally {
      setIsBatchVerifyingMx(false);
      setBatchMxProgress('');
    }
  }, [extractionResult.filteredRecords]);

  const handleExcludeRecord = useCallback((id: string) => {
    setExcludedRecordIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilterOptions((prev) => ({
      ...getDefaultContactFilterOptions(),
      defaultCountryCode: prev.defaultCountryCode,
    }));
    setSortMode('completeness_desc');
    setCurrentPage(1);
  }, []);

  // Handler: Trigger File Downloads (.xlsx, .csv, .vcf, .geojson, .json, .txt)
  const triggerDownload = useCallback(
    (content: string | Uint8Array, filename: string, mimeType: string) => {
      const blob =
        content instanceof Uint8Array
          ? new Blob([content as unknown as BlobPart], { type: mimeType })
          : new Blob([content], { type: `${mimeType};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      const timer = setTimeout(() => {
        URL.revokeObjectURL(url);
        revokeTimersRef.current.delete(timer);
      }, 1500);
      revokeTimersRef.current.add(timer);
    },
    []
  );

  // WAI-ARIA roving tab keyboard navigation helpers
  const handleEngineTabKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      const order: InputEngineTab[] = ['live_city_search', 'smart_paste_enricher'];
      const idx = order.indexOf(activeEngineTab);
      let next: InputEngineTab | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        next = order[(idx + 1) % order.length];
      } else if (e.key === 'Home') {
        next = order[0];
      } else if (e.key === 'End') {
        next = order[order.length - 1];
      }
      if (next) {
        e.preventDefault();
        setActiveEngineTab(next);
        engineTabRefs.current[next]?.focus();
      }
    },
    [activeEngineTab]
  );

  const handleOutputTabKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      const order: OutputViewMode[] = [
        'complete_profiles',
        'emails_only',
        'phones_only',
        'overpass_ql',
      ];
      const idx = order.indexOf(outputViewMode);
      let next: OutputViewMode | null = null;
      if (e.key === 'ArrowRight') {
        next = order[(idx + 1) % order.length];
      } else if (e.key === 'ArrowLeft') {
        next = order[(idx - 1 + order.length) % order.length];
      } else if (e.key === 'Home') {
        next = order[0];
      } else if (e.key === 'End') {
        next = order[order.length - 1];
      }
      if (next) {
        e.preventDefault();
        setOutputViewMode(next);
        outputTabRefs.current[next]?.focus();
      }
    },
    [outputViewMode]
  );

  const citySlug = (customCityName || 'global')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const activeDialMeta =
    COUNTRY_DIAL_META[filterOptions.defaultCountryCode] || COUNTRY_DIAL_META.PK;

  const hasActiveFilters = Boolean(
    filterOptions.requireEmail ||
    filterOptions.requirePhone ||
    filterOptions.corporateEmailOnly ||
    filterOptions.mobileWhatsappOnly ||
    filterOptions.requireWebsite ||
    filterOptions.minCompletenessScore > 0 ||
    filterOptions.selectedSector !== 'all' ||
    filterOptions.selectedProfessionId !== 'all' ||
    filterOptions.selectedCityFilter !== 'all' ||
    filterOptions.searchQuery
  );

  return (
    <div className="kt-business-finder w-full min-w-0 max-w-full space-y-6">
      {/* ============================================================================
          TOP BAR: SAMPLE DATASETS & LOCAL EXECUTION STATUS BADGE
         ============================================================================ */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Dual-Engine Business &amp; Contact Studio
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Client-Side RAM + Free Overpass API
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Instant Sample Packs:
            </span>
            {SAMPLE_BUSINESS_DATASETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSamplePreset(sample.id)}
                className="min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-500"
              >
                {sample.badge}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearAll}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 sm:py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================================
          DUAL-ENGINE INPUT WORKBENCH (TAB 1: LIVE CITY FINDER | TAB 2: SMART PASTE)
         ============================================================================ */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        {/* Engine Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Input Engine Mode"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
        >
          <button
            ref={(el) => { engineTabRefs.current.live_city_search = el; }}
            id="kt-tab-engine-live"
            type="button"
            role="tab"
            aria-selected={activeEngineTab === 'live_city_search'}
            aria-controls="kt-panel-engine-live"
            tabIndex={activeEngineTab === 'live_city_search' ? 0 : -1}
            onKeyDown={handleEngineTabKeyDown}
            onClick={() => setActiveEngineTab('live_city_search')}
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${activeEngineTab === 'live_city_search'
                ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
          >
            <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Engine 1: Live City &amp; Profession Finder (OpenStreetMap)</span>
          </button>

          <button
            ref={(el) => { engineTabRefs.current.smart_paste_enricher = el; }}
            id="kt-tab-engine-paste"
            type="button"
            role="tab"
            aria-selected={activeEngineTab === 'smart_paste_enricher'}
            aria-controls="kt-panel-engine-paste"
            tabIndex={activeEngineTab === 'smart_paste_enricher' ? 0 : -1}
            onKeyDown={handleEngineTabKeyDown}
            onClick={() => setActiveEngineTab('smart_paste_enricher')}
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${activeEngineTab === 'smart_paste_enricher'
                ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
          >
            <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Engine 2: Google Search / Maps &amp; Directory Paste Enricher</span>
          </button>
        </div>

        {/* ENGINE 1 PANEL: LIVE CITY & PROFESSION SEARCH */}
        {activeEngineTab === 'live_city_search' && (
          <div id="kt-panel-engine-live" role="tabpanel" aria-labelledby="kt-tab-engine-live" className="space-y-4">
            {/* Clean 3-Control Primary Row */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* 1. City Preset Dropdown (60 Global Cities Across 6 Continents) */}
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="kt-city-preset"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  1. Global City Preset (60 Cities)
                </label>
                <select
                  id="kt-city-preset"
                  aria-label="Select City Preset"
                  value={selectedCityPresetId}
                  onChange={(e) => handleSelectCityPreset(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <optgroup label="Americas (US, Canada, Mexico, Brazil)">
                    {CITY_PRESETS.filter((c) =>
                      ['US', 'CA', 'MX', 'BR'].includes(c.countryCode)
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.dialCode}) — {c.countryName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="UK & Europe (London, Paris, Berlin, Madrid, Milan, Zurich...)">
                    {CITY_PRESETS.filter((c) =>
                      [
                        'GB',
                        'DE',
                        'FR',
                        'ES',
                        'IT',
                        'NL',
                        'CH',
                        'SE',
                        'PL',
                        'IE',
                        'TR',
                      ].includes(c.countryCode)
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.dialCode}) — {c.countryName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Middle East & Africa (Dubai, Riyadh, Doha, Cairo, Lagos...)">
                    {CITY_PRESETS.filter((c) =>
                      [
                        'AE',
                        'SA',
                        'QA',
                        'OM',
                        'KW',
                        'EG',
                        'ZA',
                        'NG',
                        'KE',
                      ].includes(c.countryCode)
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.dialCode}) — {c.countryName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="South Asia (Pakistan, India, Bangladesh — 18 Cities)">
                    {CITY_PRESETS.filter((c) =>
                      ['PK', 'IN', 'BD'].includes(c.countryCode)
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.localAreaCode || c.dialCode}) —{' '}
                        {c.countryName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="East Asia, SE Asia & Oceania (Tokyo, Seoul, Singapore, Sydney...)">
                    {CITY_PRESETS.filter((c) =>
                      ['AU', 'SG', 'MY', 'JP', 'KR', 'ID'].includes(
                        c.countryCode
                      )
                    ).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.dialCode}) — {c.countryName}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* 2. Profession / Category Selector */}
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="kt-target-profession"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  2. Target Profession (36 Categories)
                </label>
                <select
                  id="kt-target-profession"
                  aria-label="Select Target Profession"
                  value={liveProfessionId}
                  onChange={(e) => setLiveProfessionId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="all">
                    All Top Professions (Clinics, Dentists, Plumbers, IT, Legal)
                  </option>
                  {(
                    Object.keys(INDUSTRY_SECTOR_LABELS) as IndustrySectorId[]
                  ).map((sectorKey) => (
                    <optgroup
                      key={sectorKey}
                      label={INDUSTRY_SECTOR_LABELS[sectorKey]}
                    >
                      {PROFESSION_REGISTRY.filter(
                        (p) => p.sector === sectorKey
                      ).map((prof) => (
                        <option key={prof.id} value={prof.id}>
                          {prof.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* 3. Any City Worldwide Input + Nominatim Locate & Radius */}
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="kt-custom-city"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  3. Any City Worldwide &amp; Radius ({radiusKm} km)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="kt-custom-city"
                    type="text"
                    value={customCityName}
                    onChange={(e) => setCustomCityName(e.target.value)}
                    placeholder="Type any city on Earth..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={isFetchingLive}
                    onClick={() => void handleLocateCustomCity()}
                    title="Auto-resolve GPS coordinates for any city worldwide"
                    className="min-h-[44px] shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-60 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    Locate
                  </button>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    aria-label="Search Radius in Kilometers"
                    className="w-20 accent-blue-600 shrink-0"
                  />
                </div>
              </div>
            </div>

            {/* Quick Profession Pills for 1-Tap Selection */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                Quick Profession Pick:
              </span>
              {[
                { id: 'all', label: 'All Professions' },
                { id: 'dentist', label: 'Dental Clinics' },
                { id: 'doctors_clinic', label: 'Doctors & Clinics' },
                { id: 'hospital', label: 'Hospitals' },
                { id: 'pharmacy', label: 'Pharmacies' },
                { id: 'plumber', label: 'Plumbers' },
                { id: 'electrician', label: 'Electricians & Solar' },
                { id: 'lawyer_legal', label: 'Lawyers' },
                { id: 'software_it', label: 'Software & IT' },
                { id: 'real_estate', label: 'Real Estate' },
                { id: 'restaurant_cafe', label: 'Restaurants' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setLiveProfessionId(pill.id)}
                  className={`min-h-[44px] sm:min-h-0 rounded-full px-3 py-2 sm:py-1 text-xs font-semibold transition ${liveProfessionId === pill.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Primary Action Bar + Progressive Disclosure Toggle */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                aria-expanded={showAdvancedQuery}
                onClick={() => setShowAdvancedQuery((v) => !v)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Advanced Query Options (GPS, Limit, Merge)</span>
                {showAdvancedQuery ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {isFetchingLive && (
                  <button
                    type="button"
                    onClick={handleCancelLiveQuery}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={isFetchingLive}
                  onClick={() => void handleRunLiveCityQuery()}
                  title="Run Live OpenStreetMap Query (Ctrl/Cmd + Enter)"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {isFetchingLive ? (
                    <>
                      <RefreshCw aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                      <span>Querying Live OpenStreetMap Database...</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span>
                        Fetch Live Businesses in{' '}
                        {customCityName || 'Selected City'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Collapsible Advanced Query Options (Preserves All Defaults) */}
            {showAdvancedQuery && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Center Coordinates (Lat / Lon)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={customLat}
                        onChange={(e) => setCustomLat(e.target.value)}
                        placeholder="Latitude"
                        aria-label="Center Latitude"
                        className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={customLon}
                        onChange={(e) => setCustomLon(e.target.value)}
                        placeholder="Longitude"
                        aria-label="Center Longitude"
                        className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="kt-max-results"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Max Overpass POIs per Query
                    </label>
                    <select
                      id="kt-max-results"
                      value={maxOverpassResults}
                      onChange={(e) =>
                        setMaxOverpassResults(Number(e.target.value))
                      }
                      className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value={100}>100 POIs (Fastest)</option>
                      <option value={250}>250 POIs (Default)</option>
                      <option value={500}>500 POIs (Dense City)</option>
                      <option value={1000}>1,000 POIs (Maximum)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="kt-min-completeness"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Minimum Lead Completeness
                    </label>
                    <select
                      id="kt-min-completeness"
                      value={filterOptions.minCompletenessScore}
                      onChange={(e) => {
                        setFilterOptions((prev) => ({
                          ...prev,
                          minCompletenessScore: Number(e.target.value),
                        }));
                        setCurrentPage(1);
                      }}
                      className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value={0}>All Leads (0%+)</option>
                      <option value={50}>Medium+ Quality (50%+)</option>
                      <option value={75}>High Completeness (75%+)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mergeLiveResults}
                      onChange={(e) => setMergeLiveResults(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      Merge &amp; deduplicate live Overpass results with existing
                      pasted directory records
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyWithContact}
                      onChange={(e) => setOnlyWithContact(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      Only fetch POIs with Phone, Email, WhatsApp, or Website
                      (Higher contact yield in dense cities)
                    </span>
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ENGINE 2 PANEL: GOOGLE SEARCH/MAPS & DIRECTORY SMART PASTE ENRICHER */}
        {activeEngineTab === 'smart_paste_enricher' && (
          <div
            id="kt-panel-engine-paste"
            role="tabpanel"
            aria-labelledby="kt-tab-engine-paste"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={handleDrop}
            className={`space-y-4 rounded-2xl border-2 border-dashed p-4 transition ${isDraggingFile
                ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-slate-800'
              }`}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Paste Google Search / Google Maps Listings, Web Directories, Raw
                  HTML, CSV, or vCard (.vcf)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Search any profession on Google or Maps (e.g.,{' '}
                  <em>&quot;best plumber in Multan&quot;</em> or{' '}
                  <em>&quot;dental clinics in Lahore&quot;</em>), press{' '}
                  <code>Ctrl+A</code> then <code>Ctrl+C</code>, and paste below to
                  extract &amp; merge every business name, email, phone, and
                  location (up to 15 MB locally).
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  aria-label="Upload contact file (.txt, .html, .csv, .tsv, .json, .vcf)"
                  accept=".txt,.html,.htm,.csv,.tsv,.json,.vcf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload File (.HTML / .CSV / .VCF)
                </button>
              </div>
            </div>

            <textarea
              aria-label="Paste directory listings, Google Maps text, HTML, CSV, or vCard"
              value={rawPasteText}
              onChange={handlePasteTextChange}
              rows={7}
              placeholder="Paste copied Google Maps search results, directory listings (Marham, Oladoc, YellowPages), website HTML source, CSV rows, or vCard (.vcf) contacts here..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-base sm:text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
            />
          </div>
        )}

        {/* Status / Error Banner with Undo Clear & Fallback CTA */}
        {(liveStatusMessage || liveErrorMessage) && (
          <div
            role={liveErrorMessage ? 'alert' : 'status'}
            aria-live="polite"
            className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-2xl p-3.5 text-xs font-medium ${liveErrorMessage
                ? 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
              }`}
          >
            <div className="flex items-start gap-2.5">
              {liveErrorMessage ? (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{liveErrorMessage || liveStatusMessage}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {undoClearSnapshot && (
                <button
                  type="button"
                  onClick={handleUndoClear}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo Clear
                </button>
              )}
              {liveErrorMessage && activeEngineTab === 'live_city_search' && (
                <button
                  type="button"
                  onClick={() => setActiveEngineTab('smart_paste_enricher')}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
                >
                  Switch to Smart Paste
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================================
          LIVE KPI TELEMETRY STRIP + COLLAPSIBLE DATA QUALITY BREAKDOWN
         ============================================================================ */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Matching Businesses
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {extractionResult.metrics.filteredRecords}
              </span>
              <span className="text-xs text-slate-500">
                / {extractionResult.metrics.totalRecords} total
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Official Emails
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {extractionResult.metrics.filteredUniqueEmails}
              </span>
              <span className="text-xs text-slate-500">
                ({extractionResult.metrics.corporateEmailsCount} corp)
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Phone Numbers (E.164)
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {extractionResult.metrics.filteredUniquePhones}
              </span>
              <span className="text-xs text-slate-500">
                ({extractionResult.metrics.whatsappMobileCount} mobile)
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              De-Obfuscated Emails
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
                {extractionResult.metrics.obfuscatedRecoveredCount}
              </span>
              <span className="text-xs text-slate-500">[at] / hex decoded</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Both Email + Phone
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                {extractionResult.metrics.recordsWithBothEmailAndPhone}
              </span>
              <span className="text-xs text-slate-500">complete leads</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Parse Speed
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {extractionResult.metrics.executionTimeMs}
              </span>
              <span className="text-xs text-slate-500">ms in RAM</span>
            </div>
          </div>
        </div>

        {/* Collapsible Data Quality & Source Mix Drawer */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={showQualityDrawer}
            onClick={() => setShowQualityDrawer((v) => !v)}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Data Quality &amp; Source Breakdown</span>
            {showQualityDrawer ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showQualityDrawer && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  Record Sources
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Live OpenStreetMap: <strong>{qualitySummary.osmCount}</strong>{' '}
                  • Pasted / File: <strong>{qualitySummary.pastedCount}</strong>
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  Email Domain Mix
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Corporate:{' '}
                  <strong>{extractionResult.metrics.corporateEmailsCount}</strong>{' '}
                  • Webmail:{' '}
                  <strong>
                    {Math.max(
                      0,
                      extractionResult.metrics.filteredUniqueEmails -
                      extractionResult.metrics.corporateEmailsCount
                    )}
                  </strong>
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  DNS MX Verification Status
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  Verified:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {qualitySummary.mxVerified}
                  </strong>{' '}
                  • No MX:{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {qualitySummary.mxFailed}
                  </strong>{' '}
                  • Unchecked: <strong>{qualitySummary.mxUnchecked}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================================
          SMART FILTERING & 1-CLICK OUTPUT VIEW SWITCHER BAR
         ============================================================================ */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        {/* 1-Click Output View Switcher */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Output View Mode"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              ref={(el) => { outputTabRefs.current.complete_profiles = el; }}
              id="kt-tab-out-complete"
              type="button"
              role="tab"
              aria-selected={outputViewMode === 'complete_profiles'}
              aria-controls="kt-panel-out-complete"
              tabIndex={outputViewMode === 'complete_profiles' ? 0 : -1}
              onKeyDown={handleOutputTabKeyDown}
              onClick={() => setOutputViewMode('complete_profiles')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${outputViewMode === 'complete_profiles'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
            >
              <Building2 aria-hidden="true" className="h-4 w-4" />
              <span>
                Complete Business Details ({extractionResult.metrics.filteredRecords})
              </span>
            </button>

            <button
              ref={(el) => { outputTabRefs.current.emails_only = el; }}
              id="kt-tab-out-emails"
              type="button"
              role="tab"
              aria-selected={outputViewMode === 'emails_only'}
              aria-controls="kt-panel-out-emails"
              tabIndex={outputViewMode === 'emails_only' ? 0 : -1}
              onKeyDown={handleOutputTabKeyDown}
              onClick={() => setOutputViewMode('emails_only')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${outputViewMode === 'emails_only'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300'
                }`}
            >
              <Mail aria-hidden="true" className="h-4 w-4" />
              <span>
                Emails Only ({extractionResult.metrics.filteredUniqueEmails})
              </span>
            </button>

            <button
              ref={(el) => { outputTabRefs.current.phones_only = el; }}
              id="kt-tab-out-phones"
              type="button"
              role="tab"
              aria-selected={outputViewMode === 'phones_only'}
              aria-controls="kt-panel-out-phones"
              tabIndex={outputViewMode === 'phones_only' ? 0 : -1}
              onKeyDown={handleOutputTabKeyDown}
              onClick={() => setOutputViewMode('phones_only')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${outputViewMode === 'phones_only'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                }`}
            >
              <Phone aria-hidden="true" className="h-4 w-4" />
              <span>
                Phone Numbers &amp; WhatsApp Only (
                {extractionResult.metrics.filteredUniquePhones})
              </span>
            </button>

            <button
              ref={(el) => { outputTabRefs.current.overpass_ql = el; }}
              id="kt-tab-out-overpass"
              type="button"
              role="tab"
              aria-selected={outputViewMode === 'overpass_ql'}
              aria-controls="kt-panel-out-overpass"
              tabIndex={outputViewMode === 'overpass_ql' ? 0 : -1}
              onKeyDown={handleOutputTabKeyDown}
              onClick={() => setOutputViewMode('overpass_ql')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${outputViewMode === 'overpass_ql'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
            >
              <Code2 aria-hidden="true" className="h-4 w-4" />
              <span>Overpass QL Query</span>
            </button>
          </div>

          {/* 5-Format Export Buttons + CRM CSV + Batch MX Verifier & Restore Excluded */}
          <div className="flex flex-wrap items-center gap-2">
            {extractionResult.metrics.filteredUniqueEmails > 0 && (
              <button
                type="button"
                disabled={isBatchVerifyingMx}
                onClick={() => void handleBatchVerifyMx()}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {isBatchVerifyingMx ? batchMxProgress : 'Batch Verify MX'}
              </button>
            )}
            {excludedRecordIds.length > 0 && (
              <button
                type="button"
                onClick={() => setExcludedRecordIds([])}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Excluded ({excludedRecordIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const bytes = exportBusinessContactsXlsx(
                  { ...extractionResult, filteredRecords: sortedFilteredRecords },
                  mxStatusMap
                );
                triggerDownload(
                  bytes,
                  `kivarotools-business-contacts-${citySlug}.xlsx`,
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel (.XLSX)
            </button>

            <button
              type="button"
              onClick={() => {
                const csv = exportBusinessContactsCsv(
                  sortedFilteredRecords,
                  mxStatusMap
                );
                triggerDownload(
                  csv,
                  `kivarotools-business-contacts-${citySlug}.csv`,
                  'text/csv'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <button
              type="button"
              title="HubSpot & Pipedrive mapped CRM columns"
              onClick={() => {
                const csv = exportBusinessContactsCrmCsv(
                  sortedFilteredRecords,
                  mxStatusMap
                );
                triggerDownload(
                  csv,
                  `kivarotools-crm-leads-${citySlug}.csv`,
                  'text/csv'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-bold text-blue-700 transition hover:border-blue-400 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Download className="h-3.5 w-3.5" />
              CRM CSV
            </button>

            <button
              type="button"
              onClick={() => {
                const vcf = exportBusinessContactsVCard(sortedFilteredRecords);
                triggerDownload(
                  vcf,
                  `kivarotools-contacts-${citySlug}.vcf`,
                  'text/vcard'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Contact className="h-3.5 w-3.5" />
              Mobile vCard (.VCF)
            </button>

            <button
              type="button"
              onClick={() => {
                const geojson = exportBusinessContactsGeoJson(
                  sortedFilteredRecords
                );
                triggerDownload(
                  geojson,
                  `kivarotools-map-${citySlug}.geojson`,
                  'application/geo+json'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Navigation className="h-3.5 w-3.5" />
              GeoJSON
            </button>

            <button
              type="button"
              onClick={() => {
                const jsonStr = exportBusinessContactsJson({
                  ...extractionResult,
                  filteredRecords: sortedFilteredRecords,
                });
                triggerDownload(
                  jsonStr,
                  `kivarotools-business-contacts-${citySlug}.json`,
                  'application/json'
                );
              }}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileJson className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>
        </div>

        {/* Multi-Dimensional Filter Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Keyword Search */}
          <div className="flex items-center gap-2 min-w-0 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-800">
            <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              aria-label="Search businesses by name, email, phone, or street"
              value={filterOptions.searchQuery}
              onChange={(e) => {
                setFilterOptions((prev) => ({
                  ...prev,
                  searchQuery: e.target.value,
                }));
                setCurrentPage(1);
              }}
              placeholder="Search name, email, phone, street..."
              className="w-full min-w-0 bg-transparent text-base sm:text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
            />
          </div>

          {/* Filter by Macro Industry Sector */}
          <div className="min-w-0">
            <select
              aria-label="Filter by Industry Sector"
              value={filterOptions.selectedSector}
              onChange={(e) => {
                setFilterOptions((prev) => ({
                  ...prev,
                  selectedSector: e.target.value as IndustrySectorId | 'all',
                  selectedProfessionId: 'all',
                }));
                setCurrentPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">All 6 Industry Sectors</option>
              {(
                Object.keys(INDUSTRY_SECTOR_LABELS) as IndustrySectorId[]
              ).map((secKey) => (
                <option key={secKey} value={secKey}>
                  {INDUSTRY_SECTOR_LABELS[secKey]} (
                  {extractionResult.metrics.sectorBreakdown[secKey] || 0})
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Profession */}
          <div className="min-w-0">
            <select
              aria-label="Filter by Profession"
              value={filterOptions.selectedProfessionId}
              onChange={(e) => {
                setFilterOptions((prev) => ({
                  ...prev,
                  selectedProfessionId: e.target.value,
                }));
                setCurrentPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">
                All Professions in Dataset ({extractionResult.records.length})
              </option>
              {availableProfessions.map(([profId, info]) => (
                <option key={profId} value={profId}>
                  {info.label} ({info.count})
                </option>
              ))}
            </select>
          </div>

          {/* Filter by City */}
          <div className="min-w-0">
            <select
              aria-label="Filter by City"
              value={filterOptions.selectedCityFilter}
              onChange={(e) => {
                setFilterOptions((prev) => ({
                  ...prev,
                  selectedCityFilter: e.target.value,
                }));
                setCurrentPage(1);
              }}
              className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">All Cities ({availableCities.length})</option>
              {availableCities.map(([city, count]) => (
                <option key={city} value={city}>
                  {city} ({count})
                </option>
              ))}
            </select>
          </div>

          {/* Default Country Dial Code Parser */}
          <div className="min-w-0">
            <select
              aria-label="Default Regional Phone Format"
              value={filterOptions.defaultCountryCode}
              onChange={(e) =>
                setFilterOptions((prev) => ({
                  ...prev,
                  defaultCountryCode: e.target.value as SupportedCountryCode,
                }))
              }
              className="min-h-[44px] sm:min-h-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(
                Object.entries(COUNTRY_DIAL_META) as Array<
                  [SupportedCountryCode, (typeof COUNTRY_DIAL_META)['US']]
                >
              ).map(([code, meta]) => (
                <option key={code} value={code}>
                  Dial Plan: {meta.name} (+{meta.dial})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 1-Click Boolean Filter Chips + Sort Control */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Quick Filters:
            </span>

            {[
              { key: 'requireEmail' as const, label: 'Has Email Only' },
              { key: 'requirePhone' as const, label: 'Has Phone Number Only' },
              {
                key: 'corporateEmailOnly' as const,
                label: 'Corporate Domain Emails Only',
              },
              {
                key: 'mobileWhatsappOnly' as const,
                label: 'Mobile / WhatsApp Numbers Only',
              },
              { key: 'requireWebsite' as const, label: 'Has Official Website' },
            ].map((chip) => {
              const active = filterOptions[chip.key];
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilterOptions((prev) => ({
                      ...prev,
                      [chip.key]: !prev[chip.key],
                    }));
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-0 rounded-full border px-3 py-2 sm:py-1 text-xs font-semibold transition ${active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                  {chip.label}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] sm:min-h-0 px-2 text-xs font-bold text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
              >
                Reset Filters
              </button>
            )}
          </div>

          {outputViewMode === 'complete_profiles' && (
            <div className="flex items-center gap-2 shrink-0">
              <ArrowUpDown aria-hidden="true" className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
              <select
                aria-label="Sort Business Results"
                value={sortMode}
                onChange={(e) => {
                  setSortMode(e.target.value as RecordSortMode);
                  setCurrentPage(1);
                }}
                className="min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="completeness_desc">Sort: Completeness %</option>
                <option value="contacts_desc">Sort: Most Contacts</option>
                <option value="distance_asc">Sort: Nearest (km)</option>
                <option value="name_asc">Sort: Name (A–Z)</option>
              </select>
            </div>
          )}
        </div>

        {/* ============================================================================
            VIEW MODE 1: COMPLETE BUSINESS PROFILES (PAGINATED MOBILE CARDS + DESKTOP TABLE)
           ============================================================================ */}
        {outputViewMode === 'complete_profiles' && (
          <div id="kt-panel-out-complete" role="tabpanel" aria-labelledby="kt-tab-out-complete" className="space-y-4">
            {sortedFilteredRecords.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-8 text-center dark:border-slate-800 dark:bg-slate-800/30 space-y-3">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  No business profiles match your active filters.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Try resetting filters, loading a sample pack above, or running a
                  live city query in Engine 1.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Mobile Responsive Cards (< 768px) */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {paginatedRecords.map((rec) => {
                    const safeWebsite = getSafeExternalUrl(rec.website);
                    return (
                      <div
                        key={`mob-${rec.id}`}
                        className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/30"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 dark:text-white break-words">
                              {rec.businessName}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                <Briefcase className="h-3 w-3" />
                                {rec.professionLabel}
                              </span>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {rec.city}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {rec.completenessScore}%
                            </span>
                            <button
                              type="button"
                              aria-label={`Exclude ${rec.businessName}`}
                              title="Exclude lead from exports"
                              onClick={() => handleExcludeRecord(rec.id)}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {safeWebsite && (
                          <a
                            href={safeWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 break-all"
                          >
                            <Globe className="h-3 w-3 shrink-0" />
                            <span>
                              {rec.website.replace(/^https?:\/\/(www\.)?/i, '')}
                            </span>
                          </a>
                        )}

                        {rec.emails.length > 0 && (
                          <div className="space-y-1.5">
                            {rec.emails.map((em) => {
                              const mxState = mxCheckMap[em.domain];
                              return (
                                <div
                                  key={em.email}
                                  className="space-y-1 rounded-xl border border-slate-200/80 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-semibold text-slate-900 dark:text-white break-all">
                                      {em.email}
                                    </span>
                                    <button
                                      type="button"
                                      aria-label={`Copy email ${em.email}`}
                                      onClick={() =>
                                        void handleCopy(
                                          em.email,
                                          `mob-em-${rec.id}-${em.email}`
                                        )
                                      }
                                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      {copiedKey ===
                                        `mob-em-${rec.id}-${em.email}` ? (
                                        <Check className="h-4 w-4 text-emerald-600" />
                                      ) : (
                                        <Copy className="h-4 w-4" />
                                      )}
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                      {em.isCorporateDomain
                                        ? 'Corporate'
                                        : 'Webmail'}
                                    </span>
                                    {em.wasObfuscated && (
                                      <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                        De-Obfuscated
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleVerifyDomainMx(em.domain)
                                      }
                                      className="min-h-[44px] sm:min-h-0 rounded bg-emerald-50 px-2.5 py-2 sm:py-1 text-xs sm:text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    >
                                      {mxState?.checking
                                        ? 'Checking MX...'
                                        : mxState?.hasMx === true
                                          ? 'MX Verified ✓'
                                          : mxState?.hasMx === false
                                            ? 'No MX Record'
                                            : 'Verify MX'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {rec.phones.length > 0 && (
                          <div className="space-y-1.5">
                            {rec.phones.map((ph) => (
                              <div
                                key={ph.e164}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                              >
                                <span className="font-mono font-bold text-slate-900 dark:text-white break-all">
                                  {ph.e164} ({ph.localDisplay})
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-label={`Copy phone ${ph.e164}`}
                                    onClick={() =>
                                      void handleCopy(
                                        ph.e164,
                                        `mob-ph-${rec.id}-${ph.e164}`
                                      )
                                    }
                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                  >
                                    {copiedKey ===
                                      `mob-ph-${rec.id}-${ph.e164}` ? (
                                      <Check className="h-4 w-4 text-emerald-600" />
                                    ) : (
                                      <Copy className="h-4 w-4" />
                                    )}
                                  </button>
                                  <a
                                    href={ph.whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[44px] inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    WhatsApp
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                          <span className="break-words">
                            {rec.streetAddress}, {rec.city}
                          </span>
                          <a
                            href={rec.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400"
                          >
                            <MapPin className="h-3 w-3 text-rose-500" />
                            Maps
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Full 5-Column Table (>= 768px) */}
                <div className="hidden md:block w-full overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-200 dark:border-slate-800">
                  <table className="min-w-[920px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                    <thead className="bg-slate-50 text-slate-900 dark:bg-slate-800/90 dark:text-white border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-3 px-3.5 font-bold">
                          Business Name &amp; Profession
                        </th>
                        <th className="py-3 px-3.5 font-bold">
                          Official Emails &amp; MX Check
                        </th>
                        <th className="py-3 px-3.5 font-bold">
                          Phone Numbers &amp; WhatsApp
                        </th>
                        <th className="py-3 px-3.5 font-bold">
                          Location, Address &amp; Maps
                        </th>
                        <th className="py-3 px-3.5 font-bold text-right">
                          Score &amp; Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      {paginatedRecords.map((rec) => {
                        const safeWebsite = getSafeExternalUrl(rec.website);
                        return (
                          <tr
                            key={rec.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            {/* Column 1: Business Name, Profession, Website */}
                            <td className="py-3.5 px-3.5 align-top max-w-[250px]">
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-bold text-sm text-slate-900 dark:text-white break-words">
                                  {rec.businessName}
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Exclude ${rec.businessName}`}
                                  title="Exclude lead from exports"
                                  onClick={() => handleExcludeRecord(rec.id)}
                                  className="shrink-0 rounded-md p-1 text-slate-600 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                  <Briefcase className="h-3 w-3" />
                                  {rec.professionLabel}
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                  {rec.city}
                                </span>
                              </div>
                              {safeWebsite && (
                                <a
                                  href={safeWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 break-all"
                                >
                                  <Globe className="h-3 w-3 shrink-0" />
                                  <span>
                                    {rec.website.replace(
                                      /^https?:\/\/(www\.)?/i,
                                      ''
                                    )}
                                  </span>
                                </a>
                              )}
                            </td>

                            {/* Column 2: Emails + Live DNS MX Check */}
                            <td className="py-3.5 px-3.5 align-top">
                              {rec.emails.length === 0 ? (
                                <span className="text-slate-600 dark:text-slate-400 italic">
                                  No email listed
                                </span>
                              ) : (
                                <div className="space-y-2">
                                  {rec.emails.map((em) => {
                                    const mxState = mxCheckMap[em.domain];
                                    return (
                                      <div
                                        key={em.email}
                                        className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-800/40"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white break-all">
                                            {em.email}
                                          </span>
                                          <button
                                            type="button"
                                            aria-label={`Copy email ${em.email}`}
                                            onClick={() =>
                                              void handleCopy(
                                                em.email,
                                                `em-${rec.id}-${em.email}`
                                              )
                                            }
                                            title="Copy Email"
                                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-slate-700"
                                          >
                                            {copiedKey ===
                                              `em-${rec.id}-${em.email}` ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </button>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${em.isCorporateDomain
                                                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                                : 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                              }`}
                                          >
                                            {em.isCorporateDomain
                                              ? 'Corporate Domain'
                                              : 'Webmail'}
                                          </span>
                                          {em.wasObfuscated && (
                                            <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                              De-Obfuscated
                                            </span>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleVerifyDomainMx(
                                                em.domain
                                              )
                                            }
                                            className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                                          >
                                            {mxState?.checking
                                              ? 'Checking MX...'
                                              : mxState?.hasMx === true
                                                ? 'MX Verified ✓'
                                                : mxState?.hasMx === false
                                                  ? 'No MX Record'
                                                  : 'Verify MX'}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>

                            {/* Column 3: Phone Numbers + 1-Click WhatsApp */}
                            <td className="py-3.5 px-3.5 align-top">
                              {rec.phones.length === 0 ? (
                                <span className="text-slate-600 dark:text-slate-400 italic">
                                  No phone listed
                                </span>
                              ) : (
                                <div className="space-y-2">
                                  {rec.phones.map((ph) => (
                                    <div
                                      key={ph.e164}
                                      className="flex flex-col gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-800/40"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                                          {ph.e164}
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            aria-label={`Copy phone ${ph.e164}`}
                                            onClick={() =>
                                              void handleCopy(
                                                ph.e164,
                                                `ph-${rec.id}-${ph.e164}`
                                              )
                                            }
                                            title="Copy Phone"
                                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                                          >
                                            {copiedKey ===
                                              `ph-${rec.id}-${ph.e164}` ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </button>
                                          <a
                                            href={ph.whatsappUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                                          >
                                            <MessageSquare className="h-2.5 w-2.5" />
                                            WhatsApp
                                          </a>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                        <span>Local: {ph.localDisplay}</span>
                                        <span>•</span>
                                        <span className="uppercase font-semibold">
                                          {ph.lineType}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>

                            {/* Column 4: Physical Location, Distance & Maps Link */}
                            <td className="py-3.5 px-3.5 align-top max-w-[240px]">
                              <div className="text-xs text-slate-700 dark:text-slate-300 break-words">
                                {rec.streetAddress}
                              </div>
                              <div className="mt-1 text-[11px] font-medium text-slate-500">
                                {rec.city}, {rec.country}
                                {rec.distanceKm !== null && (
                                  <span className="ml-1.5 font-mono text-blue-600 dark:text-blue-400">
                                    ({rec.distanceKm} km from center)
                                  </span>
                                )}
                              </div>
                              {rec.openingHours && (
                                <div className="mt-1 text-[11px] text-slate-500">
                                  Hours: {rec.openingHours}
                                </div>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <a
                                  href={rec.googleMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  <MapPin className="h-3 w-3 text-rose-500" />
                                  Google Maps
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              </div>
                            </td>

                            {/* Column 5: Completeness Score & Copy Full Card */}
                            <td className="py-3.5 px-3.5 align-top text-right">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${rec.completenessScore >= 75
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : rec.completenessScore >= 50
                                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                  }`}
                              >
                                {rec.completenessScore}% Complete
                              </span>
                              <div className="mt-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopy(
                                      `${rec.businessName} (${rec.professionLabel} - ${rec.city})\nEmails: ${rec.emails.map((e) => e.email).join(', ') || 'N/A'}\nPhones: ${rec.phones.map((p) => p.e164).join(', ') || 'N/A'}\nAddress: ${rec.streetAddress}, ${rec.city}\nWebsite: ${rec.website || 'N/A'}`,
                                      `card-${rec.id}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  {copiedKey === `card-${rec.id}` ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-600" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>Copy Profile</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                {sortedFilteredRecords.length > 25 && (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="text-slate-600 dark:text-slate-400">
                      Showing{' '}
                      <strong>
                        {pageSize <= 0
                          ? 1
                          : (safeCurrentPage - 1) * pageSize + 1}
                      </strong>
                      –
                      <strong>
                        {pageSize <= 0
                          ? sortedFilteredRecords.length
                          : Math.min(
                            safeCurrentPage * pageSize,
                            sortedFilteredRecords.length
                          )}
                      </strong>{' '}
                      of <strong>{sortedFilteredRecords.length}</strong>{' '}
                      matching businesses
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Rows per page"
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        className="min-h-[44px] sm:min-h-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs font-semibold text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value={25}>25 / page</option>
                        <option value={50}>50 / page</option>
                        <option value={100}>100 / page</option>
                        <option value={0}>Show All</option>
                      </select>

                      {pageSize > 0 && totalPages > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={safeCurrentPage <= 1}
                            aria-label="Previous page"
                            onClick={() =>
                              setCurrentPage((p) => Math.max(1, p - 1))
                            }
                            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="px-2 font-semibold text-slate-700 dark:text-slate-300">
                            {safeCurrentPage} / {totalPages}
                          </span>
                          <button
                            type="button"
                            disabled={safeCurrentPage >= totalPages}
                            aria-label="Next page"
                            onClick={() =>
                              setCurrentPage((p) => Math.min(totalPages, p + 1))
                            }
                            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ============================================================================
            VIEW MODE 2: EMAILS ONLY ISOLATION VIEW
           ============================================================================ */}
        {outputViewMode === 'emails_only' && (
          <div id="kt-panel-out-emails" role="tabpanel" aria-labelledby="kt-tab-out-emails" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email Output Format:
                </span>
                {(
                  [
                    { id: 'plain_newline', label: 'Plain List (1 per line)' },
                    { id: 'comma_separated', label: 'Comma-Separated' },
                    {
                      id: 'named_rfc5322',
                      label: 'Named ("Business <email>")',
                    },
                    { id: 'domain_grouped', label: 'Grouped by Domain' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setEmailCopyFormat(fmt.id)}
                    className={`min-h-[44px] sm:min-h-0 rounded-xl px-3 py-2 sm:py-1.5 text-xs font-semibold transition ${emailCopyFormat === fmt.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(emailsOnlyText, 'copy-all-emails')
                  }
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                >
                  {copiedKey === 'copy-all-emails' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied All Emails!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        Copy {extractionResult.metrics.filteredUniqueEmails}{' '}
                        Emails
                      </span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      emailsOnlyText,
                      `kivarotools-emails-only-${citySlug}.txt`,
                      'text/plain'
                    )
                  }
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .TXT
                </button>
              </div>
            </div>

            <textarea
              readOnly
              aria-label="Isolated email addresses output"
              value={
                emailsOnlyText ||
                'No emails match the current profession/city filter.'
              }
              rows={10}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>
        )}

        {/* ============================================================================
            VIEW MODE 3: PHONE NUMBERS & WHATSAPP ONLY ISOLATION VIEW
           ============================================================================ */}
        {outputViewMode === 'phones_only' && (
          <div id="kt-panel-out-phones" role="tabpanel" aria-labelledby="kt-tab-out-phones" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phone Format:
                </span>
                {(
                  [
                    {
                      id: 'e164_newline',
                      label: `International E.164 (+${activeDialMeta.dial}...)`,
                    },
                    {
                      id: 'local_newline',
                      label: `Local Dial (${activeDialMeta.name})`,
                    },
                    {
                      id: 'whatsapp_links',
                      label: 'WhatsApp Click-to-Chat Links',
                    },
                    {
                      id: 'named_directory',
                      label: 'Business Name + Profession + Phone',
                    },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setPhoneCopyFormat(fmt.id)}
                    className={`min-h-[44px] sm:min-h-0 rounded-xl px-3 py-2 sm:py-1.5 text-xs font-semibold transition ${phoneCopyFormat === fmt.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(phonesOnlyText, 'copy-all-phones')
                  }
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  {copiedKey === 'copy-all-phones' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied All Phones!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        Copy {extractionResult.metrics.filteredUniquePhones}{' '}
                        Phones
                      </span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      phonesOnlyText,
                      `kivarotools-phones-only-${citySlug}.txt`,
                      'text/plain'
                    )
                  }
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .TXT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const vcf = exportBusinessContactsVCard(
                      sortedFilteredRecords
                    );
                    triggerDownload(
                      vcf,
                      `kivarotools-contacts-${citySlug}.vcf`,
                      'text/vcard'
                    );
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Contact className="h-3.5 w-3.5" />
                  Download .VCF
                </button>
              </div>
            </div>

            <textarea
              readOnly
              aria-label="Isolated phone numbers output"
              value={
                phonesOnlyText ||
                'No phone numbers match the current profession/city filter.'
              }
              rows={10}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>
        )}

        {/* ============================================================================
            VIEW MODE 4: OVERPASS QL QUERY INSPECTOR
           ============================================================================ */}
        {outputViewMode === 'overpass_ql' && (
          <div id="kt-panel-out-overpass" role="tabpanel" aria-labelledby="kt-tab-out-overpass" className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Generated Overpass QL query for{' '}
                <strong>{customCityName}</strong> ({radiusKm} km radius around{' '}
                <code>
                  {customLat}, {customLon}
                </code>
                , limit <strong>{maxOverpassResults}</strong>):
              </p>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    extractionResult.generatedOverpassQl,
                    'copy-overpass-ql'
                  )
                }
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-purple-700"
              >
                {copiedKey === 'copy-overpass-ql' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied Query</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Overpass QL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="w-full overflow-x-auto rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 dark:border-slate-800">
              {extractionResult.generatedOverpassQl}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
// END OF FILE: components/tools/LocalBusinessContactFinder.tsx