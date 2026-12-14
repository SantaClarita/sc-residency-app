<script lang="ts">
import { defineComponent } from 'vue';
import proj4 from 'proj4';
import { GoogleMap, AdvancedMarker } from 'vue3-google-map';

const COUNCIL_DISTRICT_REPS: Record<string, string> = {
  '1': 'Pasty Ayala',
  '2': 'Brett Haddoak',
  '3': 'Jason Gibbs',
  '4': 'Laurene Weste',
  '5': 'Kelvin Driscoll',
};

function formatCouncilDistrict(rawValue: unknown): string {
  const raw = (rawValue ?? '').toString().trim();
  if (!raw) return 'N/A';

  const match = raw.match(/\b([1-5])\b/);
  const rep = match?.[1] ? COUNCIL_DISTRICT_REPS[match[1]] : undefined;
  return rep ? `${raw} - ${rep} (City Council Rep)` : raw;
}

interface Feature {
  attributes: Record<string, any>;
  geometry?: { x: number; y: number };
}

export default defineComponent({
  name: 'SearchBar',
  components: { GoogleMap, AdvancedMarker },

  data() {
    return {
      center: { lat: 40.689247, lng: -74.044502 },
      markerPosition: null as { lat: number; lng: number } | null,

      searchQuery: '',
      maxResults: 20,
      isLoading: false,
      alert: false,
      results: [] as Feature[],
      selectedResult: null as Feature | null,
      debounceTimer: null as number | null,
      optionRefs: [] as (HTMLElement | null)[],
      shareCopied: false,

      mapId: 'DEMO_MAP_ID', // replace with your real Map ID

      disclaimerText:
        'Every reasonable effort has been made to ensure the accuracy of the presented information. However, the City of Santa Clarita assumes no liability for any errors or omissions.',

      fieldMap: {
        BLDG_ADRES: 'Street Address',
        JURIS: 'Jurisdiction',
        AIN: 'Parcel Number',
        TRACTNUM: 'Tract Number',
        XSTREETMAJ: 'Major Intersection',
        XSTREETMIN: 'Minor Intersection',
        CouncilDis: 'Council District',
        OAKTREE: 'Oak Trees on Property?',
        SMD: 'Streetlight Maint District',
        WATERPURV: 'Water Purveyor',
        ANNEX: 'Annexation Date',
        TRASHDAY: 'Trash Collection Day',
        SWEEPDAY: 'Street Sweeping',
        LAMD: 'LMD Zone',
        FIREZONE: 'Within Firezone?',
        UDC_CODE: 'Zoning',
        ZONING: 'Zoning (Pre-July 2013)',
        GENPLAN: 'General Plan Code',
        YEARBUILT: 'Year Built (per Assessor)',
        DFIRM: 'Floodzone',
        POOL_SPA: 'Pool or Spa',
        RD_ZONE: "Sheriff's Reporting District",
        RD_DEP: 'Sheriff Name',
        RD_PHONE: 'Sheriff Phone Number',
        RD_EMAIL: 'Sheriff Email',
        ACRES: 'Acreage Size (GIS)',
      } as Record<string, string>,

      categories: {
        'About Your Property': ['BLDG_ADRES', 'AIN', 'TRACTNUM', 'YEARBUILT', 'ACRES'],
        'Location & Neighborhood': [
          'JURIS',
          'CouncilDis',
          'RD_ZONE',
          'RD_DEP',
          'RD_PHONE',
          'RD_EMAIL',
          'ZONING',
          'UDC_CODE',
          'GENPLAN',
        ],
        Services: ['TRASHDAY', 'SWEEPDAY', 'SMD', 'WATERPURV', 'LAMD'],
        Features: ['OAKTREE', 'POOL_SPA'],
        'Safety & Environment': ['FIREZONE', 'DFIRM'],
        'Nearby/Context': ['XSTREETMAJ', 'XSTREETMIN', 'ANNEX'],
      },

      highlightedIdx: -1,
    };
  },

  computed: {
    hasResults(): boolean {
      return this.results.length > 0 && !this.selectedResult;
    },

    displayFields() {
      if (!this.selectedResult) return [];
      return Object.entries(this.fieldMap).map(([fieldKey, label]) => {
        let value = this.selectedResult!.attributes[fieldKey];
        if (!value || (typeof value === 'string' && value.trim() === '')) value = 'N/A';
        else if (typeof value === 'object') value = JSON.stringify(value);
        return { fieldKey, label, value };
      });
    },

    groupedFields() {
      if (!this.selectedResult) return {};
      const grouped: Record<string, any[]> = {};
      const attrs = this.selectedResult!.attributes || {};
      for (const [groupName, keys] of Object.entries(this.categories)) {
        const items: any[] = [];
        const usedKeys = new Set<string>();
        let addedDistrict = false;
        let addedContact = false;

        for (const fieldKey of keys) {
          if (usedKeys.has(fieldKey)) continue;

          // combine sheriff zone and name
          if ((fieldKey === 'RD_ZONE' || fieldKey === 'RD_DEP') && !addedDistrict) {
            const zone = (attrs['RD_ZONE'] ?? '').toString().trim();
            const dep = (attrs['RD_DEP'] ?? '').toString().trim();
            const value = !zone && !dep ? 'N/A' : zone && dep ? `${zone} - ${dep}` : zone || dep;
            items.push({ fieldKey: 'RD_ZONE_RD_DEP', label: "Sheriff's Reporting District", value });
            usedKeys.add('RD_ZONE');
            usedKeys.add('RD_DEP');
            addedDistrict = true;
            continue;
          }

          // combine sheriff phone and email
          if ((fieldKey === 'RD_PHONE' || fieldKey === 'RD_EMAIL') && !addedContact) {
            const phone = (attrs['RD_PHONE'] ?? '').toString().trim();
            const email = (attrs['RD_EMAIL'] ?? '').toString().trim();
            const value = !phone && !email ? 'N/A' : phone && email ? `${phone} | ${email}` : phone || email;
            items.push({ fieldKey: 'RD_CONTACT', label: 'Sheriff Contact Information', value });
            usedKeys.add('RD_PHONE');
            usedKeys.add('RD_EMAIL');
            addedContact = true;
            continue;
          }

          const label = this.fieldMap[fieldKey];
          if (!label) continue;
          let value =
            fieldKey === 'CouncilDis'
              ? formatCouncilDistrict(attrs[fieldKey])
              : attrs[fieldKey];
          if (!value || (typeof value === 'string' && value.trim() === '')) value = 'N/A';
          items.push({ fieldKey, label, value });
        }

        grouped[groupName] = items;
      }
      return grouped;
    },
  },

  watch: {
    '$route.query': {
      immediate: true,
      async handler(this: any, newQuery: Record<string, string | undefined>) {
        const queryText = newQuery.query;
        if (queryText && queryText !== this.searchQuery) {
          this.searchQuery = queryText;
          await this.onSearch();

          const list = Array.isArray(this.results) ? this.results : [];
          if (list.length === 1 && !this.selectedResult) {
            this.selectResult(list[0]);
          }
        }
      },
    },
  },

  methods: {
    async onSearch() {
      if (!this.searchQuery?.trim()) return;

      this.$router.replace({ query: { ...this.$route.query, query: this.searchQuery.trim() } });

      this.isLoading = true;
      this.alert = false;
      this.highlightedIdx = -1;

      const replacedString = encodeURIComponent(this.searchQuery);

      const query =
        `https://maps.santa-clarita.com/arcgis/rest/services/Property/MapServer/2/query` +
        `?where=BLDG_ADRES+LIKE+%27%25${replacedString}%25%27` +
        `&outFields=*` +
        `&returnGeometry=true` +
        `&orderByFields=BLDG_ADRES` +
        `&resultRecordCount=${this.maxResults}` +
        `&f=pjson`;

      try {
        const response = await fetch(query); // GET
        const data = await response.json();
        this.results = Array.isArray(data.features) ? data.features : [];
        this.highlightedIdx = this.results.length ? 0 : -1;
      } catch (err) {
        console.error(err);
        this.alert = true;
        this.results = [];
        this.highlightedIdx = -1;
      } finally {
        this.isLoading = false;
      }
    },

    onClear() {
      this.searchQuery = '';
      this.results = [];
      this.selectedResult = null;
      this.alert = false;
      this.highlightedIdx = -1;
      this.$router.replace({ query: {} });

      this.$nextTick(() => {
        const el = this.$refs.searchInput as HTMLInputElement | undefined;
        el?.focus();
        el?.setSelectionRange?.(0, 0);
      });
    },

    async onShare() {
      try {
        const url = window.location.href;
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
        else {
          const temp = document.createElement('input');
          temp.value = url;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        this.shareCopied = true;
        window.setTimeout(() => (this.shareCopied = false), 2000);
      } catch (e) {
        console.error('Failed to copy link', e);
        alert('Unable to copy link. You can copy the address bar URL.');
      }
    },

    checkAutoSearch() {
      this.selectedResult = null;
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = window.setTimeout(() => {
        const length = this.searchQuery.trim().length;
        if (length >= 2) this.onSearch();
        else {
          this.results = [];
          this.alert = false;
          this.highlightedIdx = -1;
        }
      }, 500);
    },

    getFieldClasses(field: { fieldKey: string; value: any }) {
      const baseClasses = 'p-3 rounded-lg border-2 flex flex-col gap-1';
      if (field.fieldKey === 'JURIS') {
        const isCity = (field.value ?? '').toString().trim().toUpperCase() === 'CITY';
        return [baseClasses, isCity ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'];
      }
      return [baseClasses, 'bg-white border-gray-300'];
    },

    selectResult(result: Feature) {
      this.selectedResult = result;
      this.searchQuery = result.attributes.BLDG_ADRES;

      this.$router.replace({ query: { ...this.$route.query, query: this.searchQuery } });

      this.results = [];
      this.highlightedIdx = -1;

      if (result.geometry?.x && result.geometry?.y) {
        const statePlaneCalV =
          '+proj=lcc +lat_1=34.03333333333333 +lat_2=35.46666666666667 +lat_0=33.5 +lon_0=-118 +x_0=2000000.0 +y_0=500000.0 +ellps=GRS80 +datum=NAD83 +units=us-ft +no_defs';
        const wgs84 = '+proj=longlat +datum=WGS84 +no_defs';
        proj4.defs('EPSG:2229', statePlaneCalV);
        proj4.defs('EPSG:4326', wgs84);
        const [lng, lat] = proj4('EPSG:2229', 'EPSG:4326', [result.geometry.x, result.geometry.y]);
        this.center = { lat, lng };
        this.markerPosition = { lat, lng };
      }
    },

    focusOption(idx: number) {
      const el = this.optionRefs[idx] as HTMLElement | undefined;
      el?.focus();
    },

    onOptionKeydown(e: KeyboardEvent, idx: number, item: Feature) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveHighlight(1);
        this.$nextTick(() => this.focusOption(this.highlightedIdx));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveHighlight(-1);
        this.$nextTick(() => this.focusOption(this.highlightedIdx));
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.selectResult(item);
        this.$nextTick(() => (this.$refs.searchInput as HTMLInputElement)?.focus());
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.results = [];
        this.highlightedIdx = -1;
        this.$nextTick(() => (this.$refs.searchInput as HTMLInputElement)?.focus());
        return;
      }
      if (e.key === 'Tab' && (e as any).shiftKey && idx === 0) {
        e.preventDefault();
        this.$nextTick(() => (this.$refs.searchInput as HTMLInputElement)?.focus());
      }
    },

    onInputKeydown(e: KeyboardEvent) {
      if (e.key === 'Tab' && this.hasResults) {
        e.preventDefault();
        if (this.highlightedIdx < 0) this.highlightedIdx = 0;
        this.$nextTick(() => this.focusOption(this.highlightedIdx));
        return;
      }
      if (e.key === 'Enter') {
        if (this.hasResults && this.highlightedIdx >= 0 && this.highlightedIdx < this.results.length) {
          e.preventDefault();
          const item = this.results[this.highlightedIdx];
          if (item) this.selectResult(item);
          return;
        }
        const val = this.searchQuery.trim();
        if (val) {
          e.preventDefault();
          this.$router.replace({ query: { ...this.$route.query, query: val } });
          if (!this.hasResults) this.onSearch();
        }
        return;
      }

      if (!this.hasResults) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveHighlight(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveHighlight(-1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.results = [];
        this.highlightedIdx = -1;
      }
    },

    moveHighlight(delta: number) {
      const max = this.results.length - 1;
      if (max < 0) {
        this.highlightedIdx = -1;
        return;
      }
      let next = this.highlightedIdx + delta;
      if (next < 0) next = max;
      if (next > max) next = 0;
      this.highlightedIdx = next;

      this.$nextTick(() => {
        const id = `opt-${this.highlightedIdx}`;
        document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
      });
    },
  },
});
</script>

<template>
  <div>
    <!-- Search Container -->
    <div class="relative w-full max-w-[800px] mt-4 mx-auto px-4">
      <!-- Search bar (combobox-like) -->
      <div class="flex rounded-md border-2 overflow-hidden border-[var(--sc-green)]" role="combobox"
        aria-haspopup="listbox" :aria-expanded="hasResults ? 'true' : 'false'" aria-owns="search-listbox"
        :aria-controls="hasResults ? 'search-listbox' : undefined"
        :aria-activedescendant="hasResults && highlightedIdx >= 0 ? `opt-${highlightedIdx}` : undefined">
        <div class="relative flex-1">
          <input v-model="searchQuery" type="text" placeholder="Enter Your Address..."
            class="w-full outline-none text-sm px-4 pr-12 py-3 bg-white text-gray-700 placeholder-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            aria-autocomplete="list" aria-controls="search-listbox" @input="checkAutoSearch" @keydown="onInputKeydown"
            @keydown.esc="onClear" ref="searchInput" />

          <!-- Clear -->
          <button v-if="searchQuery" @click="onClear" type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-md hover:bg-gray-100"
            aria-label="Clear search" title="Clear">
            <span class="text-xl leading-none text-gray-500">&times;</span>
          </button>
        </div>

        <!-- Submit -->
        <button type="button"
          class="flex items-center justify-center px-5 text-white hover:opacity-90 active:opacity-80 transition"
          style="background-color: var(--sc-green); border-radius: 0" @click="onSearch">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192.904 192.904" width="16" aria-hidden="true">
            <path
              d="m190.707 180.101-47.078-47.077c11.702-14.072 18.752-32.142 18.752-51.831C162.381 36.423 125.959 0 81.191 0 36.422 0 0 36.423 0 81.193c0 44.767 36.422 81.187 81.191 81.187 19.688 0 37.759-7.049 51.831-18.751l47.079 47.078a7.474 7.474 0 0 0 5.303 2.197 7.498 7.498 0 0 0 5.303-12.803zM15 81.193C15 44.694 44.693 15 81.191 15c36.497 0 66.189 29.694 66.189 66.193 0 36.496-29.692 66.187-66.189 66.187C44.693 147.38 15 117.689 15 81.193z"
              fill="white" />
          </svg>
        </button>
      </div>

      <p class="mt-2 text-xs leading-relaxed text-gray-600 italic text-left" role="note" aria-label="Disclaimer">
        <strong class="not-italic text-gray-700">Disclaimer:</strong>
        {{ disclaimerText }}
      </p>

      <!-- Actions -->
      <div v-if="selectedResult" class="flex items-center justify-end gap-4">
        <button type="button" :disabled="!selectedResult" @click="onShare" class="inline-flex items-center gap-2 mt-2 px-3 py-2 rounded-[10px] font-bold tracking-wider transition
                 focus:outline-none focus:ring-2 focus:ring-emerald-500/30
                 disabled:opacity-50 disabled:cursor-not-allowed
                 hover:text-[var(--sc-green)]"
          :class="shareCopied ? 'text-[var(--sc-green)]' : 'text-[var(--sc-blue)]'" title="Copy shareable link"
          aria-label="Copy shareable link">
          <svg width="20" height="20" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fill-rule="evenodd" clip-rule="evenodd"
              d="M3.5 5.00006C3.22386 5.00006 3 5.22392 3 5.50006L3 11.5001C3 11.7762 3.22386 12.0001 3.5 12.0001L11.5 12.0001C11.7761 12.0001 12 11.7762 12 11.5001L12 5.50006C12 5.22392 11.7761 5.00006 11.5 5.00006L10.25 5.00006C9.97386 5.00006 9.75 4.7762 9.75 4.50006C9.75 4.22392 9.97386 4.00006 10.25 4.00006L11.5 4.00006C12.3284 4.00006 13 4.67163 13 5.50006L13 11.5001C13 12.3285 12.3284 13.0001 11.5 13.0001L3.5 13.0001C2.67157 13.0001 2 12.3285 2 11.5001L2 5.50006C2 4.67163 2.67157 4.00006 3.5 4.00006L4.75 4.00006C5.02614 4.00006 5.25 4.22392 5.25 4.50006C5.25 4.7762 5.02614 5.00006 4.75 5.00006L3.5 5.00006ZM7 1.6364L5.5682 3.0682C5.39246 3.24393 5.10754 3.24393 4.9318 3.0682C4.75607 2.89246 4.75607 2.60754 4.9318 2.4318L7.1818 0.181802C7.26619 0.09741 7.38065 0.049999 7.5 0.049999C7.61935 0.049999 7.73381 0.09741 7.8182 0.181802L10.0682 2.4318C10.2439 2.60754 10.2439 2.89246 10.0682 3.0682C9.89246 3.24393 9.60754 3.24393 9.4318 3.0682L8 1.6364L8 8.5C8 8.77614 7.77614 9 7.5 9C7.22386 9 7 8.77614 7 8.5L7 1.6364Z"
              fill="currentColor" />
          </svg>
          <span>{{ shareCopied ? 'COPIED' : 'SHARE' }}</span>
        </button>
      </div>

      <!-- Autocomplete dropdown -->
      <div v-if="hasResults" id="search-listbox" class="absolute top-full left-0 right-0 z-50 w-full max-h-60 overflow-y-auto
               bg-white text-gray-900 shadow-lg rounded-b-lg border border-gray-200
               scroll-py-2 overscroll-contain" role="listbox" aria-label="Search results">
        <button v-for="(result, idx) in results" :key="idx" type="button" :id="`opt-${idx}`" role="option"
          :aria-selected="highlightedIdx === idx ? 'true' : 'false'" class="block w-full mx-auto rounded-md text-left text-base font-sans
                 py-2 pr-10 pl-3 outline-none transition-colors duration-150"
          :class="highlightedIdx === idx ? 'bg-[var(--sc-green)] text-white' : 'bg-white text-gray-900 hover:bg-gray-50'"
          @mouseenter="highlightedIdx = idx" @focus="highlightedIdx = idx"
          @keydown="onOptionKeydown($event, idx, result)" @mousedown.prevent="selectResult(result)"
          :ref="el => (optionRefs[idx] = el as unknown as HTMLElement)"
          :aria-label="`Select ${result.attributes.BLDG_ADRES}`">
          <div class="truncate">{{ result.attributes.BLDG_ADRES }}</div>
        </button>
      </div>
    </div>

    <!-- Google Maps -->
    <div v-if="selectedResult" class="flex justify-center mt-3 px-4">
      <GoogleMap api-key="AIzaSyDKVsRqiLLPd_TmbcPhdQFiuBdFpqmwcyY" :mapId="mapId" class="w-full max-w-[768px] h-[40vh]"
        mapTypeId="hybrid" :center="center" :zoom="17">
        <AdvancedMarker :options="{ position: markerPosition ?? center }" />
      </GoogleMap>
    </div>

    <!-- Grouped results -->
    <div v-if="selectedResult" class="max-w-[768px] mx-auto mt-6 px-4 text-left">
      <div v-for="(fields, groupName) in groupedFields" :key="groupName" class="mb-8">
        <h3 class="text-xl font-bold text-[var(--sc-green)] mb-3 pb-1">{{ groupName }}</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div v-for="field in fields" :key="field.fieldKey"
            :class="getFieldClasses(field)">
            <div class="text-neutral-700 font-semibold">{{ field.label }}</div>
            <div class="text-black">{{ field.value }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
