

## Description



## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# visionage
$ npm run start:dev

# production mode
$ npm run start:prod
```

## CORS

En développement, l'API autorise les origines `localhost`, `127.0.0.1` et les
adresses IPv4 privées, quel que soit leur port. En production, définissez
`CORS_ORIGINS` comme une liste d'origines séparées par des virgules, par exemple
`https://app.example.com`.

Pour utiliser l'application directement sur le PC, même sans Wi-Fi, démarrez le
backend et Vite puis ouvrez `http://localhost:5173`.
Pour l'ouvrir depuis un téléphone connecté au même Wi-Fi, utilisez l'adresse
IPv4 actuelle du PC; elle peut changer selon le réseau. Dans ce réseau, ouvrez
`http://192.168.1.178:5173`. Le backend écoute sur le réseau local au port
`3000`, et son adresse est automatiquement déduite de l'hôte du frontend.

## Règles des modules financiers et d'audit

- `POST /payments` accepte `ESPECES`, `CARTE_BANCAIRE`, `VIREMENT` ou `AUTRE`.
  Le champ `reference` est obligatoire sauf pour `ESPECES`; `date` est au
  format `YYYY-MM-DD`. Les anciennes transactions `CHEQUE` restent lisibles,
  mais ce mode n'est plus accepté pour créer un paiement.
- `POST /expenses` et `PATCH /expenses/:id` refusent une date postérieure au
  jour courant. Les rôles `ADMIN` et `MANAGER` peuvent consulter, ajouter et
  modifier les dépenses; seul `ADMIN` peut les supprimer.
- Une réservation passe à `CONVERTIE` uniquement lors de la création d'un
  contrat avec `POST /rentals` et son `reservationId`.
- `GET /reports?from=YYYY-MM-DD&to=YYYY-MM-DD` filtre les locations par date de
  départ, les revenus par date de paiement et les dépenses par date. L'accès
  est réservé aux administrateurs.
- Les fournisseurs et le journal d'activité sont accessibles aux rôles
  `ADMIN` et `MANAGER`. Le journal est en lecture seule et enregistre les
  connexions réussies ainsi que les opérations de création, modification et
  suppression réussies.

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment



```bash
$ npm install -g @nestjs
$ mau deploy
```



