import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

const { width } = Dimensions.get('window');

const TRANSLATIONS = {
  en: {
    title: 'Choose a language',
    continueBtn: 'Continue',
  },
  ta: {
    title: 'மொழியை தேர்வு செய்யவும்',
    continueBtn: 'தொடரவும்',
  },
};

export default function LanguageSelectScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const setLanguage = useAppStore((state) => state.setLanguage);
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  
  const [lang, setLang] = useState<'en' | 'ta'>('en');

  const handleContinue = () => {
    setLanguage(lang);
    navigation.navigate('CustomerMobileLogin');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={false}
      />

      <View style={styles.content}>
        <View style={[styles.cardContainer, { backgroundColor: colors.surface, paddingBottom: Math.max(insets?.bottom || 0, 24) }]}>
          {/* Header Row */}
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
              {TRANSLATIONS[lang].title}
            </Text>
            <View style={styles.countryBadge}>
              <Text style={styles.flagEmoji}>🇮🇳</Text>
              <Text style={[styles.countryText, { color: colors.primary }]}>India</Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color={colors.primary} />
            </View>
          </View>

          {/* Side-by-Side Cards */}
          <View style={styles.cardsRow}>
            {/* English Card */}
            <TouchableOpacity
              style={[
                styles.langCard,
                {
                  backgroundColor: lang === 'en' ? (isDark ? 'rgba(26, 115, 232, 0.08)' : '#F1F7FC') : (isDark ? '#1E293B' : '#FAFAFA'),
                  borderColor: lang === 'en' ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setLang('en')}
              activeOpacity={0.8}
            >
              <View style={styles.cardInfo}>
                <Text style={[styles.langCardTitle, { color: lang === 'en' ? colors.primary : colors.textPrimary }]}>
                  English
                </Text>
                <Text style={[styles.langCardSubtitle, { color: colors.textSecondary }]}>
                  English
                </Text>
              </View>
            </TouchableOpacity>

            {/* Tamil Card */}
            <TouchableOpacity
              style={[
                styles.langCard,
                {
                  backgroundColor: lang === 'ta' ? (isDark ? 'rgba(26, 115, 232, 0.08)' : '#F1F7FC') : (isDark ? '#1E293B' : '#FAFAFA'),
                  borderColor: lang === 'ta' ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setLang('ta')}
              activeOpacity={0.8}
            >
              <View style={styles.cardInfo}>
                <Text style={[styles.langCardTitle, { color: lang === 'ta' ? colors.primary : colors.textPrimary }]}>
                  Tamil
                </Text>
                <Text style={[styles.langCardSubtitle, { color: colors.textSecondary }]}>
                  தமிழ்
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            style={[styles.continueBtn, { backgroundColor: colors.primary }]}
            onPress={handleContinue}
            activeOpacity={0.85}
          >
            <Text style={styles.continueBtnText}>{TRANSLATIONS[lang].continueBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  cardContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    gap: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  countryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  flagEmoji: {
    fontSize: 16,
  },
  countryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  langCard: {
    flex: 1,
    height: 88,
    borderRadius: 16,
    borderWidth: 1.8,
    padding: 16,
    justifyContent: 'center',
  },
  cardInfo: {
    alignItems: 'flex-start',
  },
  langCardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  langCardSubtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  continueBtn: {
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  continueBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
