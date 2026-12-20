# Modules

Three domain modules. Each one owns its data and exposes only use cases. See [domain.md](../../../../docs/context/domain.md) for the vocabulary.

| Module         | Owns                                                   |
| -------------- | ------------------------------------------------------ |
| `restaurants`  | Restaurant, its time zone and settings, shifts, tables |
| `reservations` | Reservation and its lifecycle                          |
| `customers`    | Customer, their contact details and no-show history    |

## Use cases

Each built use case links to its `<name>.use-case.md`, next to its code: who may call it, its entry points and what it checks.

| Module         | Use case                                                                                                                      | Who                                                                                                       | Rules involved                                            |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `restaurants`  | [Get restaurant](../../src/modules/restaurants/application/get-restaurant/get-restaurant.use-case.md)                         | other modules                                                                                             |                                                           |
| `restaurants`  | [Get restaurant setup](../../src/modules/restaurants/application/get-restaurant-setup/get-restaurant-setup.use-case.md)       | manager                                                                                                   |                                                           |
| `restaurants`  | [Add shift](../../src/modules/restaurants/application/add-shift/add-shift.use-case.md)                                        | manager                                                                                                   | shift closes after it opens, no overlap on a weekday      |
| `restaurants`  | [Remove shift](../../src/modules/restaurants/application/remove-shift/remove-shift.use-case.md)                               | manager                                                                                                   | existing reservations keep their table                    |
| `restaurants`  | [Add table](../../src/modules/restaurants/application/add-table/add-table.use-case.md)                                        | manager                                                                                                   | code unique in the restaurant                             |
| `restaurants`  | [Update table](../../src/modules/restaurants/application/update-table/update-table.use-case.md)                               | manager                                                                                                   | unique code, still seats the reservations to come         |
| `restaurants`  | [Remove table](../../src/modules/restaurants/application/remove-table/remove-table.use-case.md)                               | manager                                                                                                   | no reservation to come uses it                            |
| `reservations` | [Create reservation](../../src/modules/reservations/application/create-reservation/create-reservation.use-case.md)            | customer (own), staff, manager, service account                                                           | open shift, smallest table, fixed duration, no-show block |
| `reservations` | [Check availability](../../src/modules/reservations/application/check-availability/check-availability.use-case.md)            | customer, staff, manager, service account                                                                 | open shift, smallest table, fixed duration                |
| `reservations` | [Cancel reservation](../../src/modules/reservations/application/cancel-reservation/cancel-reservation.use-case.md)            | customer (own), staff, manager, service account                                                           | cancellation window                                       |
| `reservations` | [List my reservations](../../src/modules/reservations/application/list-my-reservations/list-my-reservations.use-case.md)      | customer (own)                                                                                            | only their own reservations, by page                      |
| `reservations` | [List day reservations](../../src/modules/reservations/application/list-day-reservations/list-day-reservations.use-case.md)   | staff, manager                                                                                            | only their restaurant's day                               |
| `reservations` | [Modify reservation](../../src/modules/reservations/application/modify-reservation/modify-reservation.use-case.md)            | customer (own), staff, manager                                                                            | cancellation window, open shift, smallest table           |
| `reservations` | [Mark no-show](../../src/modules/reservations/application/mark-no-show/mark-no-show.use-case.md)                              | staff, manager                                                                                            | lifecycle                                                 |
|                | `reservations`                                                                                                                | [Get table usage](../../src/modules/reservations/application/get-table-usage/get-table-usage.use-case.md) | other modules                                             | upcoming reservations of a table, before it is removed or shrunk |
| `customers`    | [Get customer](../../src/modules/customers/application/get-customer/get-customer.use-case.md)                                 | other modules                                                                                             |                                                           |
| `customers`    | [List customer contacts](../../src/modules/customers/application/list-customer-contacts/list-customer-contacts.use-case.md)   | other modules                                                                                             |                                                           |
| `customers`    | [Add a no-show to history](../../src/modules/customers/application/add-no-show-to-history/add-no-show-to-history.use-case.md) | other modules                                                                                             |                                                           |

## How they depend on each other

```mermaid
flowchart LR
    subgraph reservations
        direction LR
        uc[CreateReservationUseCase]
        uc --> catPort[RestaurantCatalogPort] -. implemented by .-> catAdapter[RestaurantCatalogAdapter]
        uc --> histPort[NoShowHistoryPort] -. implemented by .-> histAdapter[NoShowHistoryAdapter]
    end
    subgraph restaurants
        getRestaurant[GetRestaurantUseCase]
    end
    subgraph customers
        getCustomer[GetCustomerUseCase]
    end
    catAdapter -- calls --> getRestaurant
    histAdapter -- calls --> getCustomer
```

`reservations` is the core. It asks `restaurants` for shifts, tables and settings, and asks `customers` for no-show history. Each need is a port in the `reservations` domain, written in its own words (`BookableRestaurant`, not the restaurants module's `Restaurant`). An adapter in `reservations/infrastructure` implements it by calling the other module's public use case and translating the result: an anti-corruption layer.
