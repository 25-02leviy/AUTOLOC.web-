// =============================================================================
// src/modules/auth/setup-admin.dto.ts
// =============================================================================
// DTO POUR LA CRÉATION DU COMPTE ADMINISTRATEUR INITIAL (PREMIER DÉMARRAGE)
//
// RÔLE :
// Valide les données saisies lors du tout premier démarrage de l'application
// lorsque la base de données ne contient encore aucun compte administrateur.
// Une fois un administrateur créé, cette opération est définitivement verrouillée.
// =============================================================================

import { IsEmail, Length, IsString, IsNotEmpty } from 'class-validator';

export class SetupAdminDto {
  @IsNotEmpty({ message: 'Le nom complet est obligatoire.' })
  @Length(3, 60, { message: 'Le nom doit contenir entre 3 et 60 caractères.' })
  @IsString()
  fullname!: string;

  @IsNotEmpty({ message: "Le nom d'utilisateur est obligatoire." })
  @Length(3, 25, { message: "L'identifiant doit contenir entre 3 et 25 caractères." })
  @IsString()
  username!: string;

  @IsNotEmpty({ message: "L'adresse email est obligatoire." })
  @IsEmail({}, { message: 'Veuillez renseigner une adresse email valide.' })
  email!: string;

  @IsNotEmpty({ message: 'Le mot de passe est obligatoire.' })
  @Length(6, 40, { message: 'Le mot de passe doit comporter au minimum 6 caractères.' })
  @IsString()
  password!: string;
}
