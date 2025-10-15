<script lang="ts">
import { defineComponent } from 'vue';
import proj4 from 'proj4';

interface Feature {
  attributes: Record<string, any>;
  geometry?: { x: number; y: number };
}

export default defineComponent({
  name: 'SearchBar',
  data() {
    return {
      center: { lat: 40.689247, lng: -74.044502 },
      markerPosition: null as { lat: number; lng: number } | null,
      searchQuery: '',
      isLoading: false,
      alert: false,
      results: [] as Feature[],
      selectedResult: null as Feature | null,
      debounceTimer: null as number | null,
      shareCopied: false,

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
        ZONING: 'Zoning',
        UDC_CODE: 'Zoning (Pre-July 2013)',
        GENPLAN: 'General Plan Code',
        YEARBUILT: 'Year Built (per Assessor)',
        DFIRM: 'Floodzone',
        POOL_SPA: 'Pool or Spa',
        RD_ZONE: "Sheriff's Reporting District",
        ACRES: 'Acreage Size (GIS)',
      },

      categories: {
        'About Your Property': ['BLDG_ADRES', 'AIN', 'TRACTNUM', 'YEARBUILT', 'ACRES'],
        'Location & Neighborhood': [
          'JURIS',
          'CouncilDis',
          'RD_ZONE',
          'ZONING',
          'UDC_CODE',
          'GENPLAN',
        ],
        Features: ['OAKTREE', 'POOL_SPA'],
        'Safety & Environment': ['FIREZONE', 'DFIRM'],
        Services: ['TRASHDAY', 'SWEEPDAY', 'SMD', 'WATERPURV', 'LAMD'],
        'Nearby/Context': ['XSTREETMAJ', 'XSTREETMIN', 'ANNEX'],
      },
    };
  },

  computed: {
    displayFields() {
      if (!this.selectedResult) return [];
      return Object.entries(this.fieldMap).map(([fieldKey, label]) => {
        let value = this.selectedResult!.attributes[fieldKey];
        if (!value || (typeof value === 'string' && value.trim() === '')) {
          value = 'N/A';
        } else if (typeof value === 'object') {
          value = JSON.stringify(value);
        }
        return { fieldKey, label, value };
      });
    },

    groupedFields() {
      if (!this.selectedResult) return {};
      const grouped: Record<string, any[]> = {};
      for (const [groupName, keys] of Object.entries(this.categories)) {
        grouped[groupName] = keys
          .map((fieldKey) => {
            const label = this.fieldMap[fieldKey];
            let value = this.selectedResult!.attributes[fieldKey];
            if (!value || (typeof value === 'string' && value.trim() === '')) {
              value = 'N/A';
            }
            return { fieldKey, label, value };
          })
          .filter((f) => f.label);
      }
      return grouped;
    },
  },

  watch: {
    '$route.query': {
      immediate: true,
      async handler(this: any, newQuery: Record<string, string | undefined>) {
        const queryText = newQuery.query;
        const ain = newQuery.ain;
        if (queryText && queryText !== this.searchQuery) {
          this.searchQuery = queryText;
          await this.onSearch();
          if (ain && Array.isArray(this.results)) {
            const match = this.results.find(
              (r: any) => r.attributes?.AIN?.toString() === ain.toString()
            );
            if (match) this.selectResult(match);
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
      const replacedString = this.searchQuery.replace(/#/g, '%23');
      const query = `https://maps.santa-clarita.com/arcgis/rest/services/Property/MapServer/2/query?where=BLDG_ADRES+LIKE+%27%25${replacedString}%25%27&outFields=*&returnGeometry=true&f=pjson`;
      try {
        const response = await fetch(query, { method: 'POST' });
        const data = await response.json();
        this.results = Array.isArray(data.features) ? data.features : [];
      } catch (err) {
        console.error(err);
        this.alert = true;
      } finally {
        this.isLoading = false;
      }
    },

    onClear() {
      this.searchQuery = '';
      this.results = [];
      this.selectedResult = null;
      this.alert = false;
      this.$router.replace({ query: {} });
    },

    async onShare() {
      try {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const temp = document.createElement('input');
          temp.value = url;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        this.shareCopied = true;
        window.setTimeout(() => {
          this.shareCopied = false;
        }, 2000);
      } catch (e) {
        console.error('Failed to copy link', e);
        alert('Unable to copy link. You can copy the address bar URL.');
      }
    },

    checkAutoSearch() {
      this.selectedResult = null;
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = window.setTimeout(() => {
        const wordCount = this.searchQuery.trim().split(/\s+/).filter(Boolean).length;
        if (wordCount >= 2) this.onSearch();
      }, 1000);
    },

    selectResult(result: Feature) {
      this.selectedResult = result;
      this.searchQuery = result.attributes.BLDG_ADRES;
      this.results = [];
      this.$router.replace({
        query: { ...this.$route.query, query: this.searchQuery, ain: result.attributes.AIN },
      });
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
  },
});
</script>

<template>
  <div>
    <!-- Search Container -->
    <div class="relative w-full max-w-[800px] mt-4 mx-auto px-4">
      <!-- Search bar -->
      <div class="flex rounded-md border-2 overflow-hidden border-[var(--sc-green)]">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Enter Your Address..."
          class="w-full outline-none bg-white text-gray-600 text-sm px-4 py-3"
          @keyup.enter="onSearch"
          @input="checkAutoSearch"
        />
        <button
          type="button"
          class="flex items-center justify-center px-5"
          style="background-color: var(--sc-green); border-radius: 0"
          @click="onSearch"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192.904 192.904" width="16">
            <path
              d="m190.707 180.101-47.078-47.077c11.702-14.072 18.752-32.142 18.752-51.831C162.381 36.423 125.959 0 81.191 0 36.422 0 0 36.423 0 81.193c0 44.767 36.422 81.187 81.191 81.187 19.688 0 37.759-7.049 51.831-18.751l47.079 47.078a7.474 7.474 0 0 0 5.303 2.197 7.498 7.498 0 0 0 5.303-12.803zM15 81.193C15 44.694 44.693 15 81.191 15c36.497 0 66.189 29.694 66.189 66.193 0 36.496-29.692 66.187-66.189 66.187C44.693 147.38 15 117.689 15 81.193z"
              fill="white"
            />
          </svg>
        </button>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-4 justify-between">
        <button
          type="button"
          class="flex items-center justify-center mt-2 pt-2 font-bold tracking-wider hover:text-[var(--sc-green)] rounded-[10px] border-transparent focus:ring-0 outline-none shadow-none"
          :class="'text-[var(--sc-blue)]'"
          @click="onClear"
        >
          CLEAR
        </button>
        <button
          type="button"
          class="flex items-center justify-center mt-2 pt-2 font-bold tracking-wider hover:text-[var(--sc-green)] rounded-[10px] border-transparent focus:ring-0 outline-none shadow-none"
          :class="shareCopied ? 'text-[var(--sc-green)]' : 'text-[var(--sc-blue)]'"
          title="Copy shareable link"
          aria-label="Copy shareable link"
          @click="onShare"
        >
          {{ shareCopied ? 'COPIED' : 'SHARE' }}
        </button>
      </div>

      <!-- Dropdown -->
      <div
        v-if="results.length && !selectedResult"
        class="absolute top-full left-0 right-0 w-full bg-white rounded-b-lg z-50 max-h-[240px] overflow-y-auto py-2 shadow-lg"
      >
        <div
          v-for="(result, idx) in results"
          :key="idx"
          class="w-[95%] mx-auto mb-2 p-3 border border-[var(--sc-green)] bg-white flex flex-col gap-1 rounded-lg cursor-pointer transition-colors duration-200 hover:bg-[var(--sc-green)] hover:text-white font-[helvetica] text-left"
          @click="selectResult(result)"
        >
          <div class="text-base">{{ result.attributes.BLDG_ADRES }}</div>
        </div>
      </div>
    </div>

    <!-- Google Maps -->
    <div v-if="selectedResult" class="flex justify-center mt-3 px-4">
      <GMapMap
        :center="center"
        :zoom="17"
        map-type-id="terrain"
        :options="{ zoomControl: true }"
        class="w-full max-w-[768px] h-[40vh]"
      >
        <template v-if="markerPosition">
          <GMapMarker :position="markerPosition" />
        </template>
      </GMapMap>
    </div>

    <!-- Grouped results -->
    <div v-if="selectedResult" class="max-w-[768px] mx-auto mt-6 px-4 text-left">
      <div v-for="(fields, groupName) in groupedFields" :key="groupName" class="mb-8">
        <h2 class="text-xl font-bold text-[var(--sc-green)] mb-3 pb-1">{{ groupName }}</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="field in fields"
            :key="field.fieldKey"
            class="bg-white p-4 rounded-lg border-2 border-gray-300 flex flex-col gap-2"
          >
            <div class="text-neutral-700 font-semibold">{{ field.label }}</div>
            <div class="text-black">{{ field.value }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
