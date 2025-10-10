<script lang="ts">
import { defineComponent } from "vue";
import proj4 from "proj4";

interface Feature {
  attributes: Record<string, any>;
  geometry?: { x: number; y: number };
}

export default defineComponent({
  name: "SearchBar",

  data() {
    return {
      center: { lat: 40.689247, lng: -74.044502 },
      markerPosition: null as { lat: number; lng: number } | null,
      searchQuery: "",
      isLoading: false,
      alert: false,
      results: [] as Feature[],
      selectedResult: null as Feature | null,
      debounceTimer: null as number | null,

      fieldMap: {
        BLDG_ADRES: "Street Address",
        JURIS: "Jurisdiction",
        AIN: "Parcel Number",
        TRACTNUM: "Tract Number",
        XSTREETMAJ: "Major Intersection",
        XSTREETMIN: "Minor Intersection",
        CouncilDis: "Council District",
        OAKTREE: "Oak Trees on Property?",
        SMD: "Streetlight Maint District",
        WATERPURV: "Water Purveyor",
        ANNEX: "Annexation Date",
        TRASHDAY: "Trash Collection Day",
        SWEEPDAY: "Street Sweeping",
        LAMD: "LMD Zone",
        FIREZONE: "Within Firezone?",
        ZONING: "Zoning",
        UDC_CODE: "Zoning (Pre-July 2013)",
        GENPLAN: "General Plan Code",
        YEARBUILT: "Year Built (per Assessor)",
        DFIRM: "Floodzone",
        POOL_SPA: "Pool or Spa",
        RD_ZONE: "Sheriff's Reporting District",
        ACRES: "Acreage Size (GIS)"
      },

      categories: {
        "About Your Property": ["BLDG_ADRES", "AIN", "TRACTNUM", "YEARBUILT", "ACRES"],
        "Location & Neighborhood": ["JURIS", "CouncilDis", "RD_ZONE", "ZONING", "UDC_CODE", "GENPLAN"],
        "Features": ["OAKTREE", "POOL_SPA"],
        "Safety & Environment": ["FIREZONE", "DFIRM"],
        "Services": ["TRASHDAY", "SWEEPDAY", "SMD", "WATERPURV", "LAMD"],
        "Nearby/Context": ["XSTREETMAJ", "XSTREETMIN", "ANNEX"]
      },
    };
  },

  computed: {
    displayFields(): { fieldKey: string; label: string; value: any }[] {
      if (!this.selectedResult) return [];
      return Object.entries(this.fieldMap).map(([fieldKey, label]) => {
        let value = this.selectedResult!.attributes[fieldKey];
        if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
          value = "N/A";
        } else if (typeof value === "object") {
          value = JSON.stringify(value);
        }
        return { fieldKey, label, value };
      });
    },

    groupedFields(): Record<string, { fieldKey: string; label: string; value: any }[]> {
      if (!this.selectedResult) return {};
      const grouped: Record<string, { fieldKey: string; label: string; value: any }[]> = {};
      for (const [groupName, keys] of Object.entries(this.categories)) {
        grouped[groupName] = keys
          .map((fieldKey) => {
            const label = this.fieldMap[fieldKey];
            let value = this.selectedResult!.attributes[fieldKey];
            if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
              value = "N/A";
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

        // if the link also includes an AIN, auto-select that result
        if (ain && Array.isArray(this.results)) {
          const match = this.results.find(
            (r: any) => r.attributes?.AIN?.toString() === ain.toString()
          );
          if (match) {
            this.selectResult(match);
          }
        }
      }
    },
  },
},
  methods: {
    async onSearch(): Promise<void> {
      if (!this.searchQuery || this.searchQuery.trim().length < 1) return;

      this.$router.replace({
        query: { ...this.$route.query, query: this.searchQuery.trim() },
      });

      this.isLoading = true;
      this.alert = false;

      const replacedString = this.searchQuery.replace(/#/g, "%23");
      const query = `https://maps.santa-clarita.com/arcgis/rest/services/Property/MapServer/2/query?where=BLDG_ADRES+LIKE+%27%25${replacedString}%25%27&outFields=*&returnGeometry=true&f=pjson`;

      try {
        const response = await fetch(query, { method: "POST" });
        const data = await response.json();
        this.results = Array.isArray(data.features) ? data.features : [];
      } catch (err) {
        console.error(err);
        this.alert = true;
      } finally {
        this.isLoading = false;
      }
    },

    onClear(): void {
      this.searchQuery = "";
      this.results = [];
      this.selectedResult = null;
      this.alert = false;
      this.$router.replace({ query: {} });
    },

    checkAutoSearch(): void {
      this.selectedResult = null;
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = window.setTimeout(() => {
        const wordCount = this.searchQuery.trim().split(/\s+/).filter(Boolean).length;
        if (wordCount >= 2) {
          this.onSearch();
        }
      }, 300);
    },

    selectResult(result: Feature): void {
      this.selectedResult = result;
      this.searchQuery = result.attributes.BLDG_ADRES;
      this.results = [];

      this.$router.replace({
        query: { ...this.$route.query, query: this.searchQuery, ain: result.attributes.AIN },
      });

      if (result.geometry?.x && result.geometry?.y) {
        const statePlaneCalV =
          "+proj=lcc +lat_1=34.03333333333333 +lat_2=35.46666666666667 +lat_0=33.5 +lon_0=-118 +x_0=2000000.0 +y_0=500000.0 +ellps=GRS80 +datum=NAD83 +units=us-ft +no_defs";
        const wgs84 = "+proj=longlat +datum=WGS84 +no_defs";
        proj4.defs("EPSG:2229", statePlaneCalV);
        proj4.defs("EPSG:4326", wgs84);
        const [lng, lat] = proj4("EPSG:2229", "EPSG:4326", [result.geometry.x, result.geometry.y]);
        this.center = { lat, lng };
        this.markerPosition = { lat, lng };
      }
    },
  },
});
</script>


<template>
  <div>
    <div style="position: relative; width: 712px; margin: 16px auto 0 auto;">
      <!-- search bar -->
      <div
        class="flex rounded-md border-2 overflow-hidden"
        style="border-color: var(--sc-green);"
      >
        <input
          type="text"
          v-model="searchQuery"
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
          <!-- search icon -->
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192.904 192.904" width="16px">
            <path
              d="m190.707 180.101-47.078-47.077c11.702-14.072 18.752-32.142 18.752-51.831C162.381 36.423 125.959 0 81.191 0 36.422 0 0 36.423 0 81.193c0 44.767 36.422 81.187 81.191 81.187 19.688 0 37.759-7.049 51.831-18.751l47.079 47.078a7.474 7.474 0 0 0 5.303 2.197 7.498 7.498 0 0 0 5.303-12.803zM15 81.193C15 44.694 44.693 15 81.191 15c36.497 0 66.189 29.694 66.189 66.193 0 36.496-29.692 66.187-66.189 66.187C44.693 147.38 15 117.689 15 81.193z"
              fill="white"
            />
          </svg>
        </button>
      </div>

      <!-- clear button -->
      <button
        type="button"
        class="flex items-center justify-center mt-2 px-5 pt-2 font-bold text-[var(--sc-blue)] tracking-wider text-center hover:text-[var(--sc-green)] rounded-[10px] border-transparent focus:border-transparent focus:ring-0 outline-none"
        style="box-shadow: none;"
        @click="onClear"
      >
        CLEAR
      </button>

      <!-- dropdown -->
      <div v-if="results.length && !selectedResult" class="search-dropdown">
        <div
          v-for="(result, idx) in results"
          :key="idx"
          class="dropdown-item"
          @click="selectResult(result)"
        >
          <div class="result-text font-helvetica-lt-pro">
            {{ result.attributes.BLDG_ADRES }}
          </div>
        </div>
      </div>
    </div>

    <!-- google maps integration -->
  <div v-if="selectedResult" class="flex justify-center">
    <GMapMap
      :center="center"
      :zoom="17"
      map-type-id="terrain"
      :options="{ zoomControl: true }"
      class="w-1/2 w-[80vh] h-[40vh]"
    >
      <template v-if="markerPosition">
        <GMapMarker :position="markerPosition" />
      </template>
    </GMapMap>
  </div>


    <!-- grouped result cards -->
    <div v-if="selectedResult" class="max-w-[768px] mx-auto mt-6">

      <div v-for="(fields, groupName) in groupedFields" :key="groupName" class="mb-8">
        <h2 class="text-xl font-bold text-[var(--sc-green)] mb-3 pb-1">{{ groupName }}</h2>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="field in fields"
            :key="field.fieldKey"
            class="result-card bg-white p-4 rounded-lg shadow-sm border border-gray-200"
          >
            <div class="text-neutral-700 font-semibold">{{ field.label }}</div>
            <div class="text-black">{{ field.value }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
button:focus,
button:hover {
  outline: none;
  box-shadow: none;
}

.search-dropdown {
  position: absolute;
  top: 70%;
  left: 50%;
  transform: translateX(-50%);
  width: 712px;
  background: #ffffff;
  border-radius: 0 0 8px 8px;
  z-index: 10;
  max-height: 240px;
  overflow-y: auto;
  padding: 8px 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.dropdown-item {
  width: 95%;
  margin: 0 auto 8px auto;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #14a552;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.dropdown-item:hover {
  background: #14a552;
  color: #fff !important;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin: 24px auto 0 auto;
  width: 95%;
  max-width: 700px;
}

.result-card {
  padding: 10px 12px;
  border-radius: 12px;
  border: 2px solid #D7D7D7;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
  word-wrap: break-word;
}

.font-helvetica-lt-pro {
  font-family: 'Helvetica LT Pro', Helvetica, Arial, sans-serif;
}
.font-rubik {
  font-family: 'Rubik', sans-serif;
}

.result-text {

  font-size: 1rem;
}
</style>
