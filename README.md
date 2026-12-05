 # Aplikacja pogodowa

Aplikacja służy do sprawdzania pogody dla wybranego miasta. Ten dokument opisuje jej przeznaczenie, podstawowy sposób użycia oraz funkcjonalność **Ulubione**.

## Spis treści

- [Zakres aplikacji](#zakres-aplikacji)
- [Korzystanie z aplikacji](#korzystanie-z-aplikacji)
- [Ulubione](#ulubione)
- [Dane pogodowe](#dane-pogodowe)
- [Obsługa błędów](#obsługa-błędów)
- [Prywatność i dostępność](#prywatność-i-dostępność)
- [Konfiguracja projektu](#konfiguracja-projektu)
- [Rozwój i utrzymanie](#rozwój-i-utrzymanie)

## Zakres aplikacji

Aplikacja pogodowa pozwala wyszukać miasto i wyświetlić dostępne dla niego informacje pogodowe. Zakres prezentowanych danych zależy od funkcjonalności aplikacji oraz dostawcy danych pogodowych.

Dokumentacja nie zakłada konkretnej technologii, dostawcy API, formatu prognozy ani sposobu przechowywania danych, ponieważ te informacje nie zostały podane.

## Korzystanie z aplikacji

1. Otwórz aplikację.
2. Wpisz nazwę miasta w polu wyszukiwania.
3. Uruchom wyszukiwanie.
4. Zapoznaj się z informacjami pogodowymi wyświetlonymi dla znalezionej lokalizacji.

Jeśli podana nazwa jest niejednoznaczna, wybierz właściwą lokalizację, o ile aplikacja udostępnia taką możliwość. Dostępne jednostki i szczegóły prognozy zależą od implementacji.

## Ulubione

Sekcja **Ulubione** umożliwia **dodawanie konkretnych miast do ulubionych**. Wyszukaj miasto, a następnie dodaj je do ulubionych za pomocą dostępnej w aplikacji funkcji.

Funkcjonalność obejmuje dodawanie miast. Nie umożliwia usuwania ani edytowania ulubionych ani wykonywania innych operacji na liście. Sposób przechowywania ulubionych i ich dostępność po ponownym uruchomieniu aplikacji zależą od konfiguracji projektu.

## Dane pogodowe

Informacje pogodowe są dostarczane przez źródło danych skonfigurowane w projekcie. Przed uruchomieniem lub wdrożeniem należy sprawdzić konfigurację integracji, wymagane parametry oraz warunki korzystania z wybranego dostawcy.

Nie umieszczaj kluczy API ani innych sekretów w kodzie lub repozytorium. Przechowuj je w bezpiecznej konfiguracji środowiska zgodnie z przyjętym sposobem uruchamiania projektu.

## Obsługa błędów

Interfejs powinien przekazywać użytkownikowi zrozumiałą informację, gdy:

- nie podano nazwy miasta;
- nie znaleziono pasującej lokalizacji;
- nazwa miasta wskazuje na więcej niż jedną lokalizację;
- nie można połączyć się ze źródłem danych;
- źródło danych zwróciło błąd lub niekompletną odpowiedź.

Komunikaty nie powinny ujawniać kluczy API, danych konfiguracyjnych ani szczegółów wewnętrznych aplikacji.

## Prywatność i dostępność

- Wyszukiwanie powinno działać na podstawie lokalizacji podanej przez użytkownika; dokumentacja nie zakłada korzystania z geolokalizacji.
- Należy ograniczyć przetwarzanie i przechowywanie danych do informacji niezbędnych do działania aplikacji.
- Interfejs powinien być czytelny, mieć opisane pola i przyciski oraz umożliwiać obsługę klawiaturą.
- Informacji nie należy przekazywać wyłącznie za pomocą koloru.

## Konfiguracja projektu

W dostarczonych informacjach nie określono języka programowania, frameworka, menedżera pakietów ani poleceń uruchomieniowych. Aby zachować zgodność z projektem, instrukcje instalacji, uruchamiania i testowania należy uzupełnić na podstawie jego faktycznej konfiguracji.

Przed uruchomieniem sprawdź pliki projektu i skonfiguruj wymagane ustawienia integracji pogodowej. Nie wpisuj przykładowych lub fikcyjnych wartości jako działającej konfiguracji.

## Rozwój i utrzymanie

Przy zmianach w aplikacji aktualizuj dokumentację tak, aby odpowiadała rzeczywistemu zachowaniu interfejsu i integracji. W szczególności uzupełnij:

- wymagania i kroki instalacji oraz uruchomienia;
- dostawcę danych pogodowych i wymagane ustawienia;
- zakres prezentowanych informacji oraz jednostki;
- sposób weryfikacji zmian i uruchamiania testów.

Sekcja **Ulubione** umożliwia dodawanie konkretnych miast do ulubionych i pozostaje ograniczona do tej funkcji, zgodnie z założeniem produktu.
