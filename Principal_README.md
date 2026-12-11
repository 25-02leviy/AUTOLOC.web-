# CarRentalApp

Application de gestion d'une agence de location de véhicules. Le dépôt contient une interface React/Vite dans `frontend` et une API NestJS/TypeORM dans `backend`.
Nb : pour un meilleur rendu visuel, lancer avec navigateur a 80% ( crtl + (2+))

## Prérequis

- Node.js et npm
- MySQL 8 (ou une version compatible avec TypeORM)
- Git, si le projet est cloné depuis un dépôt

## 1. Préparer MySQL

Démarrez MySQL puis créez la base utilisée par défaut :

```sql
CREATE DATABASE backend CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```

La connexion est définie dans `backend/src/app.module.ts` : hôte `localhost`, port `3306`, base `backend`, utilisateur `root` et mot de passe vide. Modifiez ces paramètres pour correspondre à votre installation locale. `synchronize: true` est activé pour le développement; ne l'utilisez pas comme stratégie de migration en production.

## 2. Installer les dépendances

Ouvrez deux terminaux à la racine du projet.

Terminal 1 — API :

```powershell
cd backend
npm install
```

Terminal 2 — interface :

```powershell
cd frontend
npm install
```

## 3. Démarrer l'application

Dans le terminal backend :

```powershell
npm run start:dev
```

L'API écoute sur `http://localhost:3000` et sur les interfaces réseau locales.

Dans le terminal frontend :

```powershell
npm run dev
```

Vite affiche l'adresse locale, normalement `http://localhost:5173`. Ouvrez-la dans un navigateur. Le frontend déduit par défaut l'adresse API à partir du nom d'hôte de la page et du port 3000.
Nb : pour un meilleur rendu visuel, lancer avec navigateur a 80% ( crtl + (2+))

Pour imposer une adresse d'API différente, créez `frontend/.env.local` :

```dotenv
VITE_API_URL=http://localhost:3000
```

Après une première installation sans utilisateurs, l'application permet d'initialiser le compte administrateur. Conservez ses identifiants en lieu sûr.

## Utilisation depuis un téléphone sur le même réseau
(ajou pesonel pou test et inovasyon)
Lancez les deux serveurs sur le PC, puis ouvrez `http://ADRESSE-IP-DU-PC:5173` sur le téléphone. L'adresse IP dépend du réseau utilisé. Si la détection automatique ne joint pas l'API, définissez `VITE_API_URL=http://ADRESSE-IP-DU-PC:3000` dans `frontend/.env.local`. Le pare-feu doit autoriser les ports 5173 et 3000 sur le réseau privé.

## Commandes utiles

Frontend :

```powershell
npm run dev
npm run build
npm run preview
```
Nb : pour un meilleur rendu visuel, lancer avec navigateur a 80% ( crtl + (2+))

Backend :

```powershell
npm run start:dev
npm run build
npm run start:prod
npm run test
npm run test:e2e
```

## Configuration et notes

- Le backend lit les variables d'environnement via Nest Config. `PORT` permet de changer le port API; `CORS_ORIGINS` accepte une liste d'origines séparées par des virgules en production.
- En développement, CORS autorise les origines localhost, 127.0.0.1 et les adresses IPv4 privées.
- Les photos téléversées sont conservées dans `backend/uploads/vehicles`.
- La configuration MySQL actuelle est codée dans `backend/src/app.module.ts`; le fichier `backend/.env` ne remplace pas ces paramètres DB.
- Consultez les contrôleurs `backend/src/modules/*/*.controller.ts` et leurs DTO pour les routes et formats détaillés.
