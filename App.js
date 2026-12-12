import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, Pressable, ScrollView,
  Image, ActivityIndicator, Linking, Share,
  StyleSheet, Alert, Switch
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

const STORE_KEY = "apptrips_saved_data_v2";

const DEFAULT_THEME = {
  background: "#0B0F14",
  card: "#171F29",
  accent: "#64748B",
  text: "#F8FAFC",
  muted: "#AAB4C0",
  green: "#168A52"
};

const PLATFORMS = ["iOS", "Android"];

const FILTERS = [
  "Free", "Paid", "Games", "Educational", "Practical",
  "No Ads", "No Forced Ads", "Multiplayer",
  "Single Player", "Party Game", "Burn Time",
  "Satisfying", "Hidden Gems"
];

const KEYWORDS = {
  Games: "games",
  Educational: "educational learning study",
  Practical: "useful tools productivity utilities",
  "No Ads": "no ads ad free",
  "No Forced Ads": "no forced ads optional ads",
  Multiplayer: "multiplayer online co-op",
  "Single Player": "single player offline solo",
  "Party Game": "party games group friends",
  "Burn Time": "time killer casual games",
  Satisfying: "satisfying relaxing ASMR",
  "Hidden Gems": "indie apps unique underrated"
};

const PRESETS = [
  { name: "Midnight", colors: DEFAULT_THEME },
  { name: "Ocean", colors: { background:"#071923", card:"#102B3A", accent:"#168AAD", text:"#F1FAFF", muted:"#A6C8D8", green:"#168A52" } },
  { name: "Crimson", colors: { background:"#19090D", card:"#30151D", accent:"#B83250", text:"#FFF4F5", muted:"#D4AAB2", green:"#168A52" } },
  { name: "Forest", colors: { background:"#09160F", card:"#17291E", accent:"#397B50", text:"#F1FFF4", muted:"#A8C5AF", green:"#168A52" } },
  { name: "Lavender", colors: { background:"#130F20", card:"#241D35", accent:"#9273C8", text:"#FAF6FF", muted:"#C2B4D9", green:"#168A52" } },
  { name: "Light", colors: { background:"#F1F4F8", card:"#FFFFFF", accent:"#64748B", text:"#111827", muted:"#64748B", green:"#168A52" } },
  { name: "Dark Purple", colors: { background:"#100B1D", card:"#211735", accent:"#805AD5", text:"#FFFFFF", muted:"#B9A9D6", green:"#168A52" } }
];

const COLOR_WHEEL = [
  "#FF0000","#FF4000","#FF8000","#FFBF00",
  "#FFFF00","#BFFF00","#80FF00","#40FF00",
  "#00FF00","#00FF40","#00FF80","#00FFBF",
  "#00FFFF","#00BFFF","#0080FF","#0040FF",
  "#0000FF","#4000FF","#8000FF","#BF00FF",
  "#FF00FF","#FF00BF","#FF0080","#FF0040"
];

const DEFAULT_DICTIONARY = {
  ppl: "people",
  rn: "right now",
  smth: "something",
  idk: "I don't know",
  wit: "with",
  w: "with",
  ngl: "not gonna lie"
};

const normalize = value => String(value || "").toLowerCase();

export default function App() {
  const [page, setPage] = useState("home");
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("iOS");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [sortBy, setSortBy] = useState("Relevance");
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [recent, setRecent] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [dictionary, setDictionary] = useState(DEFAULT_DICTIONARY);
  const [fontSize, setFontSize] = useState(15);
  const [largeText, setLargeText] = useState(false);
  const [colorTarget, setColorTarget] = useState("accent");
  const [customHex, setCustomHex] = useState("#64748B");
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [storageLoaded, setStorageLoaded] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (storageLoaded) saveData();
  }, [storageLoaded, theme, history, favorites, hidden, recent, comparison, dictionary, fontSize, largeText, selectedFilters]);

  async function loadData() {
    try {
      const saved = await AsyncStorage.getItem(STORE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        setTheme(d.theme || DEFAULT_THEME);
        setHistory(d.history || []);
        setFavorites(d.favorites || []);
        setHidden(d.hidden || []);
        setRecent(d.recent || []);
        setComparison(d.comparison || []);
        setDictionary({ ...DEFAULT_DICTIONARY, ...(d.dictionary || {}) });
        setFontSize(d.fontSize || 15);
        setLargeText(d.largeText || false);
        setSelectedFilters(d.selectedFilters || []);
      }
    } catch (e) {
      console.log(e);
    }
    setStorageLoaded(true);
  }

  async function saveData() {
    try {
      await AsyncStorage.setItem(STORE_KEY, JSON.stringify({
        theme, history, favorites, hidden, recent,
        comparison, dictionary, fontSize, largeText,
        selectedFilters
      }));
    } catch (e) {
      console.log(e);
    }
  }

  const styles = makeStyles(theme, largeText ? fontSize + 3 : fontSize);

  function understand(text) {
    let output = text.toLowerCase();
    Object.entries(dictionary).forEach(([short, full]) => {
      output = output.replace(new RegExp(`\\b${short}\\b`, "gi"), full);
    });
    return output;
  }

  function toggleFilter(item) {
    setSelectedFilters(old =>
      old.includes(item)
        ? old.filter(x => x !== item)
        : [...old, item]
    );
  }

  async function searchApps(searchText = query) {
    const cleaned = understand(searchText.trim());

    if (!cleaned && selectedFilters.length === 0) {
      Alert.alert("Search something", "Describe the app you want.");
      return;
    }

    setQuery(searchText);
    setLoading(true);
    setResults([]);

    if (searchText.trim()) {
      setHistory(old => [
        searchText,
        ...old.filter(x => x !== searchText)
      ].slice(0, 20));
    }

    const terms = [
      cleaned,
      ...selectedFilters
        .filter(x => x !== "Free" && x !== "Paid")
        .map(x => KEYWORDS[x] || x)
    ].filter(Boolean).join(" ");

    if (platform === "Android") {
      setLoading(false);
      Linking.openURL(
        "https://play.google.com/store/search?q=" +
        encodeURIComponent(terms) + "&c=apps"
      );
      return;
    }

    try {
      const response = await fetch(
        "https://itunes.apple.com/search?term=" +
        encodeURIComponent(terms) +
        "&entity=software&limit=50"
      );

      const data = await response.json();
      let apps = data.results || [];

      if (selectedFilters.includes("Free")) {
        apps = apps.filter(a => Number(a.price) === 0);
      }

      if (selectedFilters.includes("Paid")) {
        apps = apps.filter(a => Number(a.price) > 0);
      }

      if (selectedFilters.includes("Games")) {
        apps = apps.filter(a =>
          normalize(a.primaryGenreName).includes("game")
        );
      }

      apps = apps.filter(a =>
        !hidden.some(h => h.trackId === a.trackId)
      );

      if (sortBy === "Rating") {
        apps.sort((a,b) =>
          (b.averageUserRating || 0) - (a.averageUserRating || 0)
        );
      } else if (sortBy === "Name") {
        apps.sort((a,b) => a.trackName.localeCompare(b.trackName));
      } else {
        apps.sort((a,b) =>
          score(b, terms) - score(a, terms)
        );
      }

      setResults(apps);
    } catch (e) {
      Alert.alert("Search failed", "Check your connection and try again.");
    }

    setLoading(false);
  }

  function score(app, terms) {
    const words = normalize(terms).split(/\s+/).filter(Boolean);
    const name = normalize(app.trackName);
    const content = normalize(
      `${app.description} ${app.primaryGenreName}`
    );
    return words.reduce((total, word) =>
      total + (name.includes(word) ? 5 : content.includes(word) ? 1 : 0), 0
    );
  }

  function chooseColor(color) {
    setCustomHex(color);
    setTheme(old => ({ ...old, [colorTarget]: color }));
  }

  function applyHex() {
    let value = customHex.trim();
    if (!value.startsWith("#")) value = "#" + value;

    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      value = value.toUpperCase();
      setCustomHex(value);
      setTheme(old => ({ ...old, [colorTarget]: value }));
    } else {
      Alert.alert("Invalid color", "Enter a six-digit HEX color.");
    }
  }

  function toggleFavorite(app) {
    setFavorites(old =>
      old.some(x => x.trackId === app.trackId)
        ? old.filter(x => x.trackId !== app.trackId)
        : [app, ...old]
    );
  }

  function toggleCompare(app) {
    setComparison(old => {
      if (old.some(x => x.trackId === app.trackId)) {
        return old.filter(x => x.trackId !== app.trackId);
      }
      if (old.length >= 3) {
        Alert.alert("Comparison full", "You can compare up to 3 apps.");
        return old;
      }
      return [...old, app];
    });
  }

  function hideApp(app) {
    setHidden(old => [...old, app]);
    setResults(old => old.filter(x => x.trackId !== app.trackId));
  }

  function openApp(app) {
    if (app.trackViewUrl) Linking.openURL(app.trackViewUrl);
    setRecent(old => [
      app,
      ...old.filter(x => x.trackId !== app.trackId)
    ].slice(0, 20));
  }

  async function shareApp(app) {
    try {
      await Share.share({
        message: `${app.trackName}\n${app.trackViewUrl || ""}`
      });
    } catch (e) {
      Alert.alert("Unable to share", "Try again.");
    }
  }

  function addDictionaryWord() {
    if (!newWord.trim() || !newMeaning.trim()) {
      Alert.alert("Missing information", "Enter both fields.");
      return;
    }
    setDictionary(old => ({
      ...old,
      [newWord.trim().toLowerCase()]: newMeaning.trim()
    }));
    setNewWord("");
    setNewMeaning("");
  }

  function clearData() {
    Alert.alert("Clear all data?", "This removes your saved information.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem(STORE_KEY);
          setFavorites([]);
          setHistory([]);
          setHidden([]);
          setRecent([]);
          setComparison([]);
          setDictionary(DEFAULT_DICTIONARY);
          setTheme(DEFAULT_THEME);
          setSelectedFilters([]);
          setFontSize(15);
          setLargeText(false);
        }
      }
    ]);
  }

  function button(label, action, selected = false) {
    return (
      <Pressable
        key={label}
        onPress={action}
        style={[
          styles.smallButton,
          selected && { backgroundColor: theme.accent }
        ]}
      >
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
    );
  }

  function appCard(app) {
    const saved = favorites.some(x => x.trackId === app.trackId);
    const compared = comparison.some(x => x.trackId === app.trackId);

    return (
      <View key={app.trackId} style={styles.appCard}>
        <View style={styles.appHeader}>
          <Image
            source={{ uri: app.artworkUrl512 || app.artworkUrl100 }}
            style={styles.appImage}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.appName}>{app.trackName}</Text>
            <Text style={styles.muted}>{app.artistName}</Text>
            <Text style={styles.muted}>
              {app.averageUserRating
                ? `${app.averageUserRating.toFixed(1)} stars`
                : "No rating available"}
            </Text>
            <Text style={styles.muted}>
              {Number(app.price) === 0 ? "Free" : `$${app.price}`}
            </Text>
          </View>
        </View>

        <Text style={styles.description} numberOfLines={4}>
          {app.description || "No description available."}
        </Text>

        <View style={styles.buttonRow}>
          {button("View App", () => openApp(app))}
          {button(saved ? "Saved" : "Save", () => toggleFavorite(app), saved)}
          {button(compared ? "Added" : "Compare", () => toggleCompare(app), compared)}
        </View>
        <View style={styles.buttonRow}>
          {button("Share", () => shareApp(app))}
          {button("Hide", () => hideApp(app))}
        </View>
      </View>
    );
  }

  function homePage() {
    return (
      <>
        <Text style={styles.heading}>Find your next app</Text>
        <Text style={styles.muted}>Describe your desire.</Text>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="I want an app that..."
          placeholderTextColor={theme.muted}
          style={styles.searchInput}
          multiline
        />

        <Pressable style={styles.primaryButton} onPress={() => searchApps()}>
          <Text style={styles.primaryButtonText}>Find Apps</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>Platform</Text>
        <View style={styles.buttonRow}>
          {PLATFORMS.map(x => button(x, () => setPlatform(x), platform === x))}
        </View>

        <Text style={styles.sectionTitle}>Filters</Text>
        <Text style={styles.muted}>Choose as many as you want.</Text>
        <View style={styles.filterGrid}>
          {FILTERS.map(item => (
            <Pressable
              key={item}
              onPress={() => toggleFilter(item)}
              style={[
                styles.filterButton,
                selectedFilters.includes(item) && {
                  backgroundColor: theme.accent
                }
              ]}
            >
              <Text style={styles.buttonText}>
                {selectedFilters.includes(item) ? "✓ " : ""}{item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Sort by</Text>
        <View style={styles.buttonRow}>
          {["Relevance", "Rating", "Name"].map(x =>
            button(x, () => setSortBy(x), sortBy === x)
          )}
        </View>

        {loading && <ActivityIndicator size="large" color={theme.accent} style={{ margin: 25 }} />}

        {results.length > 0 && (
          <Text style={styles.sectionTitle}>Results ({results.length})</Text>
        )}
        {results.map(appCard)}

        {!loading && query.length > 0 && results.length === 0 && (
          <Text style={styles.muted}>No results found. Try another search.</Text>
        )}

        <Text style={styles.sectionTitle}>Recent searches</Text>
        {history.map((item, i) => (
          <Pressable key={i} onPress={() => searchApps(item)} style={styles.historyItem}>
            <Text style={styles.bodyText}>{item}</Text>
          </Pressable>
        ))}
      </>
    );
  }

  function savedPage() {
    return (
      <>
        <Text style={styles.heading}>Saved apps</Text>
        {favorites.length ? favorites.map(appCard) : <Text style={styles.muted}>No saved apps yet.</Text>}
        <Text style={styles.sectionTitle}>Recently viewed</Text>
        {recent.length ? recent.map(appCard) : <Text style={styles.muted}>Nothing viewed yet.</Text>}
      </>
    );
  }

  function comparePage() {
    return (
      <>
        <Text style={styles.heading}>Compare apps</Text>
        <Text style={styles.muted}>Compare up to three apps.</Text>
        {comparison.map(app => (
          <View key={app.trackId} style={styles.appCard}>
            <Text style={styles.appName}>{app.trackName}</Text>
            <Text style={styles.bodyText}>Developer: {app.artistName}</Text>
            <Text style={styles.bodyText}>Rating: {app.averageUserRating || "Unavailable"}</Text>
            <Text style={styles.bodyText}>Price: {Number(app.price) === 0 ? "Free" : `$${app.price}`}</Text>
            <Text style={styles.bodyText}>Category: {app.primaryGenreName || "Unknown"}</Text>
            {button("Remove", () => toggleCompare(app))}
          </View>
        ))}
        {button("Clear comparison", () => setComparison([]))}
      </>
    );
  }

  function settingsPage() {
    return (
      <>
        <Text style={styles.heading}>Settings</Text>
        <Text style={styles.sectionTitle}>Themes</Text>

        {PRESETS.map(p => (
          <Pressable key={p.name} onPress={() => setTheme(p.colors)} style={styles.settingRow}>
            <Text style={styles.bodyText}>{p.name}</Text>
            <View style={[styles.presetCircle, { backgroundColor: p.colors.accent }]} />
          </Pressable>
        ))}

        <Text style={styles.sectionTitle}>Customize colors</Text>
        <View style={styles.buttonRow}>
          {Object.keys(DEFAULT_THEME).map(key =>
            button(key, () => {
              setColorTarget(key);
              setCustomHex(theme[key]);
            }, colorTarget === key)
          )}
        </View>

        <Text style={styles.settingTitle}>Color wheel</Text>
        <View style={styles.colorWheel}>
          {COLOR_WHEEL.map(color => (
            <Pressable
              key={color}
              onPress={() => chooseColor(color)}
              style={[
                styles.colorSwatch,
                { backgroundColor: color },
                theme[colorTarget] === color && styles.selectedSwatch
              ]}
            />
          ))}
        </View>

        <Text style={styles.settingTitle}>Custom HEX color</Text>
        <TextInput
          value={customHex}
          onChangeText={setCustomHex}
          placeholder="#64748B"
          placeholderTextColor={theme.muted}
          style={styles.searchInput}
        />
        {button("Apply HEX", applyHex)}
        {button("Reset theme", () => setTheme(DEFAULT_THEME))}

        <Text style={styles.sectionTitle}>Accessibility</Text>
        <View style={styles.settingRow}>
          <Text style={styles.bodyText}>Larger text</Text>
          <Switch value={largeText} onValueChange={setLargeText} />
        </View>
        <View style={styles.buttonRow}>
          {button("Smaller text", () => setFontSize(Math.max(12, fontSize - 1)))}
          {button("Larger text", () => setFontSize(Math.min(22, fontSize + 1)))}
        </View>

        <Text style={styles.sectionTitle}>Custom dictionary</Text>
        <TextInput value={newWord} onChangeText={setNewWord} placeholder="Short word" placeholderTextColor={theme.muted} style={styles.searchInput} />
        <TextInput value={newMeaning} onChangeText={setNewMeaning} placeholder="Meaning" placeholderTextColor={theme.muted} style={styles.searchInput} />
        {button("Add word", addDictionaryWord)}

        {Object.entries(dictionary).map(([word, meaning]) => (
          <View key={word} style={styles.settingRow}>
            <Text style={styles.bodyText}>{word} = {meaning}</Text>
            {button("Remove", () => setDictionary(old => {
              const copy = { ...old };
              delete copy[word];
              return copy;
            }))}
          </View>
        ))}

        <Text style={styles.sectionTitle}>Privacy and data</Text>
        <Text style={styles.muted}>Your preferences and saved apps are stored locally.</Text>
        {button("Clear all data", clearData)}

        <Text style={styles.sectionTitle}>About Apptrips</Text>
        <Text style={styles.bodyText}>Apptrips</Text>
        <Text style={styles.muted}>Describe your desire.</Text>
      </>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => setPage("home")}
            accessibilityRole="button"
            accessibilityLabel="Go to Discover"
            style={styles.logoButton}
          >
            <Text style={styles.logo}>Apptrips</Text>
            <Text style={styles.muted}>Describe your desire.</Text>
          </Pressable>

          <View style={styles.iconBar}>
            {[
              ["saved", "Saved", "ribbon"],
              ["compare", "Compare", "swap-horizontal"],
              ["settings", "Settings", "settings"]
            ].map(([id, label, icon]) => {
              const active = page === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => setPage(active ? "home" : id)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.iconButton,
                    active && { backgroundColor: theme.accent }
                  ]}
                >
                  <Ionicons
                    name={active ? icon : `${icon}-outline`}
                    size={22}
                    color={theme.text}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {page === "home" && homePage()}
        {page === "saved" && savedPage()}
        {page === "compare" && comparePage()}
        {page === "settings" && settingsPage()}
      </ScrollView>
    </View>
  );
}

function makeStyles(theme, fontSize) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    scroll: { flex: 1 },
    content: { padding: 18, paddingBottom: 35 },
    header: { paddingTop: 55, paddingHorizontal: 20, paddingBottom: 15, backgroundColor: theme.card },
    logo: { color: theme.text, fontSize: 27, fontWeight: "900" },
    heading: { color: theme.text, fontSize: 25, fontWeight: "800", marginBottom: 8 },
    sectionTitle: { color: theme.text, fontSize: 18, fontWeight: "800", marginTop: 24, marginBottom: 10 },
    settingTitle: { color: theme.text, fontSize: 15, fontWeight: "700", marginTop: 14 },
    muted: { color: theme.muted, fontSize: fontSize - 2, lineHeight: 20 },
    bodyText: { color: theme.text, fontSize },
    searchInput: { backgroundColor: theme.card, color: theme.text, borderRadius: 12, borderWidth: 1, borderColor: theme.accent, padding: 14, fontSize, marginTop: 12, minHeight: 48 },
    primaryButton: { backgroundColor: theme.accent, borderRadius: 12, padding: 15, alignItems: "center", marginTop: 12 },
    primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
    buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 9 },
    smallButton: { backgroundColor: theme.card, borderRadius: 9, paddingVertical: 10, paddingHorizontal: 13, marginTop: 5 },
    buttonText: { color: theme.text, fontSize: 12, fontWeight: "700" },
    appCard: { backgroundColor: theme.card, padding: 14, borderRadius: 15, marginTop: 14, borderWidth: 1, borderColor: theme.accent },
    appHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
    appImage: { width: 65, height: 65, borderRadius: 13 },
    appName: { color: theme.text, fontSize: 17, fontWeight: "800" },
    description: { color: theme.muted, fontSize: fontSize - 1, lineHeight: 19, marginTop: 12 },
    historyItem: { backgroundColor: theme.card, padding: 13, borderRadius: 9, marginTop: 7 },
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    logoButton: { flexShrink: 1 },
    iconBar: { flexDirection: "row", alignItems: "center", gap: 6 },
    iconButton: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
    settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: theme.card, padding: 12, borderRadius: 10, marginTop: 8, gap: 8 },
    presetCircle: { width: 25, height: 25, borderRadius: 15 },
    filterGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
    filterButton: { backgroundColor: theme.card, borderRadius: 9, paddingVertical: 11, paddingHorizontal: 12 },
    colorWheel: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 9, marginTop: 12 },
    colorSwatch: { width: 39, height: 39, borderRadius: 20, borderWidth: 2, borderColor: "transparent" },
    selectedSwatch: { borderWidth: 4, borderColor: theme.text }
  });
}
