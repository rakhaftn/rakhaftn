---
title: Which recipe did a sale use?
status: published
project: hapiyo
category: Entity relationships
classification: Reconstructed from verified implementation
summary: A versioned recipe links a product’s current definition to historical ingredient movements.
nodes:
  - [0, Entity, Product]
  - [1, Entity, Recipe]
  - [2, Entity, Recipe version]
  - [5, Entity, Recipe line]
  - [4, Entity, Ingredient item]
  - [3, Entity, Stock movement]
edges:
  - [0, 1, "0 or 1", "A product can have at most one recipe. A recipe belongs to one product."]
  - [1, 2, "0 to many", "A recipe can have multiple versions. Each version belongs to one recipe."]
  - [2, 5, "0 to many", "Each line belongs to a particular version and records an ingredient quantity."]
  - [5, 4, "1", "Each line references one inventory item. An item can appear on several lines."]
  - [4, 3, "0 to many", "An inventory item can have many movements. A recipe deduction records the version used as well as the item."]
---
## Read this as a relationship map

The labels give the number of destination records for one source record. The arrows describe associations, not the order in which records are written. This is a selected path through the data model. One additional link matters: a recipe version can also be referenced by many stock movements.

## Keeping history interpretable

Suppose a drink starts using more milk tomorrow. Looking up today’s recipe to explain yesterday’s deduction could give the wrong answer. Recording the recipe version with the movement preserves the context of the original calculation.

The diagram omits technical identifiers, quantities from real orders and unrelated inventory changes. A movement from another source need not represent a recipe deduction.
