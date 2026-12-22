import { View, div } from "gpui-kit";
import { checking, props } from "herdr";
import { Keeper } from "./keeper.js";
import { List } from "./list.js";
import { Menu } from "./menu.js";

export default class KeepSpaces extends View {
  init(_props, cx) {
    const part = props()?.part ?? "list";
    if (part === "menu") {
      this.view = new Menu(cx);
      return;
    }
    this.keeper = new Keeper();
    if (part === "list") this.view = new List(cx, this.keeper);
    if (!checking()) this.keeper.start(cx);
  }

  render(cx) {
    if (!checking()) this.keeper?.notice(cx);
    return this.view ? this.view.render(cx) : div();
  }
}
