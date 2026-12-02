/**
 * Coordonnées de la machine à bille, dans le repère de l'illustration d'origine.
 * Le décor (machine.webp) correspond au rectangle `0 216 1260 725` : le viewBox
 * du SVG garde l'alignement entre l'image, les numéros et les zones cliquables.
 *
 * Données pures (aucun identifiant de vidéo) : importées côté serveur pour
 * placer les numéros, et côté navigateur pour animer la bille.
 */

/** Par jour : [x du chiffre, y du chiffre, x de repos de la bille, y de repos]. */
export const STATIONS: ReadonlyArray<readonly [number, number, number, number]> = [
  [180, 292, 183, 337], [264, 304, 267, 348], [343, 313, 347, 357], [418, 322, 421, 363], [491, 332, 496, 371], [557, 340, 558, 367],
  [701, 478, 717, 425], [1041, 478, 1060, 441], [1099, 562, 1103, 532], [483, 628, 487, 603], [595, 631, 597, 606], [718, 633, 719, 609],
  [839, 633, 842, 606], [239, 569, 239, 538], [265, 648, 266, 611], [305, 735, 305, 702], [376, 745, 376, 713], [455, 754, 456, 722],
  [539, 765, 541, 735], [755, 784, 756, 750], [831, 774, 832, 740], [929, 763, 930, 729], [997, 755, 998, 720], [1145, 725, 1145, 677],
];

/** Trajectoire (commandes de chemin SVG) de la case `jour - 1` vers la case `jour`. */
export const COURBES: Readonly<Record<number, string>> = {
  2: 'Q219 339 267 348', 3: 'Q307 350 347 357', 4: 'Q381 357 421 363', 5: 'Q463 364 496 371',
  6: 'Q527 377 558 367',
  7: 'C569 373 618 394 643 401 C665 356 700 340 712 418 Q714 430 716 418 Q717 417 717 425',
  8: 'Q745 378 797 425 Q825 411 867 422 Q972 422 1041 425 Q1124 420 1142 439 Q1149 450 1113 447 Q1088 444 1060 441',
  9: 'Q1198 425 1147 497 Q1130 517 1103 532',
  10: 'C1054 557 1052 610 970 616 C848 643 600 624 487 603',
  11: 'Q542 600 597 606', 12: 'Q661 606 719 609', 13: 'Q784 607 842 606',
  14: 'C888 608 901 584 851 580 C674 565 399 477 239 538',
  15: 'C111 557 117 588 151 596 Q201 611 266 611',
  16: 'C426 623 434 673 342 685 Q288 690 305 702',
  17: 'Q341 704 376 713', 18: 'Q414 715 456 722', 19: 'Q499 725 541 735',
  20: 'C630 752 590 784 657 778 Q709 765 756 750', 21: 'Q796 744 832 740',
  22: 'Q888 736 930 729', 23: 'Q967 727 998 720',
  24: 'C1055 714 1072 636 1113 634 Q1141 631 1145 677',
};

/** Rectangle du décor dans le repère de l'illustration. */
export const DECOR = { x: 0, y: 216, largeur: 1260, hauteur: 725 } as const;

/** Position de repos de la bille sur la case `jour`. */
export function repos(jour: number): [number, number] {
  const s = STATIONS[jour - 1];
  return [s[2], s[3]];
}
