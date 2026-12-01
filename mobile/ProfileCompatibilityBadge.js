import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getFoodProfileCompatibility } from './dietaryProfile';

const STATUS_LABELS = {
  compatible: 'Compatível com seu perfil',
  incompatible: 'Não atende ao seu perfil',
  unconfirmed: 'Confirme com a loja',
};

export default function ProfileCompatibilityBadge({ food, rules = [] }) {
  if (!rules.length) return null;

  const status = getFoodProfileCompatibility(food, rules);
  if (status === 'unfiltered') return null;

  return (
    <View
      accessibilityLabel={STATUS_LABELS[status]}
      accessible
      style={[styles.badge, styles[status]]}
    >
      <Text numberOfLines={1} style={[styles.label, styles[`${status}Label`]]}>
        {STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 9,
    marginTop: 5,
    maxWidth: '100%',
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  compatible: {
    backgroundColor: '#E7F5EB',
  },
  compatibleLabel: {
    color: '#267541',
  },
  incompatible: {
    backgroundColor: '#FCE8E6',
  },
  incompatibleLabel: {
    color: '#A52A20',
  },
  label: {
    fontSize: 9,
    fontWeight: '700',
  },
  unconfirmed: {
    backgroundColor: '#FFF4D6',
  },
  unconfirmedLabel: {
    color: '#805B00',
  },
});
