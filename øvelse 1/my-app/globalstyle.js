//style til profi, login, mine reviews og favoritter skærmene
// styles/globalStyles.js
import { StyleSheet } from 'react-native';

export const globalStyles = StyleSheet.create({
  // Containers
  container: {
    flex: 1,
    padding: 30,
    backgroundColor: '#f8f9fa',
  },
  containerCentered: {
    flex: 1,
    padding: 30,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
  },

  // Typografi
  title: {
    fontSize: 28,
    fontWeight: '300',
    marginBottom: 40,
    textAlign: 'center',
    color: '#1a1a1a',
    letterSpacing: 1,
  },
  titleLarge: {
    fontSize: 32,
    fontWeight: '300',
    marginBottom: 8,
    color: '#1a1a1a',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 40,
    color: '#666',
  },
  bodyText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },

  // Inputs
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    padding: 16,
    marginBottom: 20,
    borderRadius: 8,
    fontSize: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },

  // Knapper
  // Design system
  primary: '#6C63FF',

  // Knapper
  btn: {
    backgroundColor: '#6C63FF',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#6C63FF',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnDanger: {
    backgroundColor: '#d32f2f',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  btnTextSecondary: {
    color: '#6C63FF',
    fontWeight: '600',
  },

  // Liste / rækkestilarter
  listRow: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  listMeta: {
    fontSize: 13,
    color: '#666',
  },
  iconSpacing: {
    marginRight: 10,
  },
  badge: {
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    marginLeft: 8,
  },

  // Cards/lister
  card: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },

  // Utility classes
  textCenter: {
    textAlign: 'center',
  },
  mb20: {
    marginBottom: 20,
  },
  mb40: {
    marginBottom: 40,
  },
//Forside.js
containerCentered: {
  flex: 1,
  padding: 30,
  backgroundColor: '#f8f9fa',
  justifyContent: 'center',
  alignItems: 'center',
},
});