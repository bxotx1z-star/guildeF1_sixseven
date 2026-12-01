// Roster and car numbers from the 2026 Qatar Grand Prix classification.
export const teams = [
  {
    id: 'mercedes', name: 'Mercedes', drivers: [
      { id: 'georus01', givenName: 'George', familyName: 'Russell', number: 63 },
      { id: 'andant01', givenName: 'Kimi', familyName: 'Antonelli', number: 12 },
    ],
  },
  {
    id: 'ferrari', name: 'Ferrari', drivers: [
      { id: 'chalec01', givenName: 'Charles', familyName: 'Leclerc', number: 16 },
      { id: 'lewham01', givenName: 'Lewis', familyName: 'Hamilton', number: 44 },
    ],
  },
  {
    id: 'mclaren', name: 'McLaren', drivers: [
      { id: 'lannor01', givenName: 'Lando', familyName: 'Norris', number: 1 },
      { id: 'oscpia01', givenName: 'Oscar', familyName: 'Piastri', number: 81 },
    ],
  },
  {
    id: 'redbullracing', name: 'Red Bull Racing', drivers: [
      { id: 'maxver01', givenName: 'Max', familyName: 'Verstappen', number: 3 },
      { id: 'isahad01', givenName: 'Isack', familyName: 'Hadjar', number: 6 },
    ],
  },
  {
    id: 'racingbulls', name: 'Racing Bulls', drivers: [
      { id: 'lialaw01', givenName: 'Liam', familyName: 'Lawson', number: 30 },
      { id: 'arvlin01', givenName: 'Arvid', familyName: 'Lindblad', number: 41 },
    ],
  },
  {
    id: 'alpine', name: 'Alpine', drivers: [
      { id: 'piegas01', givenName: 'Pierre', familyName: 'Gasly', number: 10 },
      { id: 'fracol01', givenName: 'Franco', familyName: 'Colapinto', number: 43 },
    ],
  },
  {
    id: 'haasf1team', name: 'Haas F1 Team', drivers: [
      { id: 'olibea01', givenName: 'Oliver', familyName: 'Bearman', number: 87 },
      { id: 'rafcam01', givenName: 'Rafael', familyName: 'Câmara', number: 51 },
    ],
  },
  {
    id: 'audi', name: 'Audi', drivers: [
      { id: 'nichul01', givenName: 'Nico', familyName: 'Hülkenberg', number: 27 },
      { id: 'gabbor01', givenName: 'Gabriel', familyName: 'Bortoleto', number: 5 },
    ],
  },
  {
    id: 'williams', name: 'Williams', drivers: [
      { id: 'carsai01', givenName: 'Carlos', familyName: 'Sainz', number: 55 },
      { id: 'alealb01', givenName: 'Alexander', familyName: 'Albon', number: 23 },
    ],
  },
  {
    id: 'astonmartin', name: 'Aston Martin', drivers: [
      { id: 'feralo01', givenName: 'Fernando', familyName: 'Alonso', number: 14 },
      { id: 'lanstr01', givenName: 'Lance', familyName: 'Stroll', number: 18 },
    ],
  },
  {
    id: 'cadillac', name: 'Cadillac', drivers: [
      { id: 'serper01', givenName: 'Sergio', familyName: 'Pérez', number: 11 },
      { id: 'valbot01', givenName: 'Valtteri', familyName: 'Bottas', number: 77 },
    ],
  },
] as const;
