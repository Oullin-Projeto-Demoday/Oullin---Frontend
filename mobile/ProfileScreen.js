import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

function PreferenceGroup({ emptyLabel, title, values }) {
  return (
    <View>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.chips}>
        {values.length ? values.map((value) => (
          <Text key={value} style={styles.chip}>{value}</Text>
        )) : (
          <Text style={styles.emptyLabel}>{emptyLabel}</Text>
        )}
      </View>
    </View>
  );
}

export default function ProfileScreen({
  user = {},
  selections = {},
  onEditPreferences,
  onSwitchAccount,
}) {
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Seu nome';
  const email = user.email || 'E-mail não informado';
  const restrictions = Array.isArray(selections.restrictions) ? selections.restrictions : [];
  const preferences = Array.isArray(selections.favoriteFoods) ? selections.favoriteFoods : [];
  const sensitivity = selections.sensitivity && !Array.isArray(selections.sensitivity)
    ? Object.entries(selections.sensitivity).map(([restriction, level]) => `${restriction}: ${level}`)
    : [];
  const crossContamination = Array.isArray(selections.crossContamination)
    ? selections.crossContamination
    : [];

  async function switchAccount() {
    setAccountError('');
    setSwitchingAccount(true);
    try {
      await onSwitchAccount();
    } catch (error) {
      console.error('Não foi possível trocar de conta.', error);
      setAccountError('Não foi possível sair da conta. Tente novamente.');
    } finally {
      setSwitchingAccount(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeader}>
          <View
            accessibilityLabel="Avatar neutro"
            accessibilityRole="image"
            accessible
            style={styles.avatar}
          >
            <View style={styles.avatarHead} />
            <View style={styles.avatarBody} />
          </View>
          <View style={styles.userInfo}>
            <Text numberOfLines={1} style={styles.userName}>{fullName}</Text>
            <Text numberOfLines={1} style={styles.userEmail}>{email}</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onEditPreferences}
          style={({ pressed }) => [styles.editPreferencesButton, pressed && styles.editPreferencesPressed]}
        >
          <Text style={styles.editPreferencesText}>Editar restrições e preferências</Text>
        </Pressable>

        <View style={styles.preferencesCard}>
          <PreferenceGroup
            emptyLabel="Nenhuma restrição selecionada"
            title="O que preciso evitar"
            values={restrictions}
          />
          <View style={styles.foodGroup}>
            <PreferenceGroup
              emptyLabel="Nenhuma preferência selecionada"
              title="Minhas refeições prediletas"
              values={preferences}
            />
          </View>
          <View style={styles.foodGroup}>
            <PreferenceGroup
              emptyLabel="Nível não informado"
              title="Nível de sensibilidade"
              values={sensitivity}
            />
          </View>
          <View style={styles.foodGroup}>
            <PreferenceGroup
              emptyLabel="Não informado"
              title="Contaminação cruzada"
              values={crossContamination}
            />
          </View>
        </View>

        <View style={styles.accountCard}>
          <Text style={styles.accountTitle}>Conta</Text>
          <Text style={styles.accountDescription}>
            Ao trocar de conta, seu endereço, carrinho e preferências salvas neste aparelho serão limpos.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={switchingAccount}
            onPress={switchAccount}
            style={({ pressed }) => [
              styles.switchAccountButton,
              (pressed || switchingAccount) && styles.switchAccountPressed,
            ]}
          >
            <Text style={styles.switchAccountText}>
              {switchingAccount ? 'Saindo...' : 'Trocar conta'}
            </Text>
          </Pressable>
          {!!accountError && (
            <Text accessibilityRole="alert" style={styles.accountError}>
              {accountError}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#FFFFFF',
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 16,
    paddingHorizontal: 10,
    paddingTop: 16,
  },
  profileHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 76,
    paddingHorizontal: 2,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#FFE7B0',
    borderRadius: 30,
    height: 60,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    width: 60,
  },
  avatarHead: {
    backgroundColor: '#FFB703',
    borderRadius: 10,
    height: 18,
    marginBottom: 4,
    width: 18,
  },
  avatarBody: {
    backgroundColor: '#FFB703',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: 17,
    width: 36,
  },
  userInfo: {
    flex: 1,
    marginLeft: 10,
  },
  userName: {
    color: '#111111',
    fontSize: 14,
    fontWeight: '700',
  },
  userEmail: {
    color: '#111111',
    fontSize: 10,
    marginTop: 3,
  },
  preferencesCard: {
    backgroundColor: '#F3F3F3',
    borderRadius: 10,
    marginTop: 8,
    paddingHorizontal: 11,
    paddingVertical: 11,
  },
  accountCard: {
    backgroundColor: '#F3F3F3',
    borderRadius: 10,
    marginTop: 14,
    padding: 12,
  },
  accountTitle: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '700',
  },
  accountDescription: {
    color: '#666666',
    fontSize: 11,
    marginTop: 5,
  },
  switchAccountButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D5D5D5',
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  switchAccountPressed: {
    opacity: 0.65,
  },
  switchAccountText: {
    color: '#124F8C',
    fontSize: 12,
    fontWeight: '700',
  },
  accountError: {
    color: '#B42318',
    fontSize: 11,
    marginTop: 8,
  },
  editPreferencesButton: {
    alignItems: 'center',
    backgroundColor: '#FFB400',
    borderRadius: 8,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  editPreferencesText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  editPreferencesPressed: {
    opacity: 0.8,
  },
  groupTitle: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 7,
  },
  chip: {
    backgroundColor: '#FFB400',
    borderRadius: 14,
    color: '#FFFFFF',
    fontSize: 9,
    marginBottom: 5,
    marginRight: 5,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  emptyLabel: {
    color: '#666666',
    fontSize: 10,
    marginBottom: 5,
  },
  foodGroup: {
    marginTop: 17,
  },
});
