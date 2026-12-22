import { View, div } from "gpui-kit";
import { checking } from "herdr";
import { Keeper } from "./keeper.js";
import { List } from "./list.js";
import { Menu } from "./menu.js";

export default class KeepSpaces extends View {
  init(props, cx) {
    const part = props?.part ?? "list";
    if (part === "menu") {
      this.view = new Menu(cx);
      return;
    }
    if (part === "list") this.view = new List(cx);
    if (checking()) return;
    this.keeper = new Keeper();
    this.keeper.start(cx);
  }

  render(cx) {
    return this.view ? this.view.render(cx) : div();
  }
}
